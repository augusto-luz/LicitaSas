import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, isNextResponse } from "@/lib/session";
import { criarAnaliseSchema } from "@/lib/validation";
import { extractTextFromPdfBuffer, extractTextFromUrl } from "@/lib/analise/extractText";
import { analisarEditalComIA } from "@/lib/analise/openai";
import { getAnaliseLimiter, rateLimitHeaders } from "@/lib/rateLimit";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15MB

export async function GET() {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  const analises = await prisma.analise.findMany({
    where: { userId: user.id },
    include: { edital: true },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ data: analises });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (isNextResponse(user)) return user;

  // Plano TRIAL não tem cota de análise com IA — só planos pagos.
  // Administradores (dono da ferramenta) têm acesso total, independente do plano.
  if (user.plano === "TRIAL" && user.role !== "ADMIN") {
    return NextResponse.json(
      {
        error: "plano_insuficiente",
        message: "Análise com IA está disponível a partir do plano Lite. Faça upgrade para continuar.",
      },
      { status: 402 }
    );
  }

  // Admin usa o limite mais alto (PREMIUM) mesmo que o campo `plano` não esteja setado como tal
  const limiter = getAnaliseLimiter(user.role === "ADMIN" || user.plano === "TRIAL" ? "PREMIUM" : user.plano);
  const limitResult = await limiter.limit(`analise:${user.id}`);
  const headers = rateLimitHeaders(limitResult);

  if (!limitResult.success) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message: `Limite de análises com IA do plano ${user.plano} atingido. Tente novamente mais tarde.`,
      },
      { status: 429, headers }
    );
  }

  const contentType = req.headers.get("content-type") || "";

  let editalTexto: string;
  let editalId: string | undefined;
  let linkExternoUsado: string | undefined;

  try {
    if (contentType.includes("multipart/form-data")) {
      // --- Upload de PDF ---
      const formData = await req.formData();
      const file = formData.get("file");
      editalId = (formData.get("editalId") as string) || undefined;

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "validation_error", message: "Arquivo PDF não enviado." },
          { status: 400 }
        );
      }
      if (file.type !== "application/pdf") {
        return NextResponse.json(
          { error: "validation_error", message: "Apenas arquivos PDF são aceitos." },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "validation_error", message: "Arquivo excede o limite de 15MB." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      editalTexto = await extractTextFromPdfBuffer(buffer);
    } else {
      // --- Link (edital já cadastrado ou externo) ---
      const body = await req.json().catch(() => null);
      const parsed = criarAnaliseSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "validation_error", issues: parsed.error.flatten() },
          { status: 400 }
        );
      }

      editalId = parsed.data.editalId;
      let url = parsed.data.linkExterno;
      linkExternoUsado = url;

      if (editalId) {
        const edital = await prisma.edital.findUnique({ where: { id: editalId } });
        if (!edital) {
          return NextResponse.json({ error: "not_found" }, { status: 404 });
        }
        url = edital.linkOriginal;
      }

      if (!url) {
        return NextResponse.json(
          { error: "validation_error", message: "Nenhum link disponível para análise." },
          { status: 400 }
        );
      }

      editalTexto = await extractTextFromUrl(url);
    }

    if (editalTexto.trim().length < 200) {
      return NextResponse.json(
        {
          error: "conteudo_insuficiente",
          message: "Não foi possível extrair texto suficiente do edital para análise.",
        },
        { status: 422 }
      );
    }

    const { resultado, custoUsd } = await analisarEditalComIA(editalTexto);

    // Se não houver editalId (link externo avulso), cria um registro mínimo de Edital
    // para manter a integridade referencial e permitir consultar depois.
    if (!editalId) {
      const linkFallback = linkExternoUsado || `upload:${user.id}:${Date.now()}`;

      const novoEdital = await prisma.edital.create({
        data: {
          orgao: "Não informado (análise avulsa)",
          uf: "NA",
          modalidade: resultado.modalidade || "Não informado",
          objeto: resultado.resumoObjeto || "Análise avulsa",
          linkOriginal: linkFallback,
          fonte: "analise_avulsa",
          cnaesRelacionados: [],
        },
      });
      editalId = novoEdital.id;
    }

    const analise = await prisma.analise.create({
      data: {
        userId: user.id,
        editalId,
        resultadoJson: resultado as any,
        custoApiUsd: custoUsd,
      },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, acao: "analise_criada", detalhes: { analiseId: analise.id, custoUsd } },
    });

    return NextResponse.json({ data: analise }, { headers });
  } catch (err: any) {
    return NextResponse.json(
      { error: "erro_analise", message: err?.message ?? "Falha ao processar análise." },
      { status: 500, headers }
    );
  }
}
