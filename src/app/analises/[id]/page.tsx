import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AnaliseEditalResult } from "@/lib/analise/types";

export default async function AnaliseDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const analise = await prisma.analise.findUnique({
    where: { id: params.id },
    include: { edital: true },
  });

  if (!analise || analise.userId !== (session.user as any).id) {
    notFound();
  }

  const resultado = analise.resultadoJson as unknown as AnaliseEditalResult;

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 24 }}>
      <span className="badge">Confiança da extração: {resultado.confiancaExtracao}</span>
      <h1>{analise.edital.orgao}</h1>
      <p style={{ color: "var(--muted)" }}>{resultado.resumoObjeto}</p>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Cronograma</h2>
        {resultado.prazos.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>Nenhum prazo identificado no texto.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {resultado.prazos.map((p, i) => (
              <li key={i} style={{ borderLeft: "3px solid var(--accent)", paddingLeft: 12, marginBottom: 10 }}>
                <strong>{p.data ?? "Data não identificada"}</strong> — {p.descricao}
                {p.observacao && <div style={{ color: "var(--muted)", fontSize: 14 }}>{p.observacao}</div>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Checklist de documentos</h2>
        <ul>
          {resultado.documentosExigidos.map((d, i) => (
            <li key={i}>
              <label>
                <input type="checkbox" /> {d.nome}{" "}
                <span className="badge">{d.obrigatorio ? "obrigatório" : "opcional"}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Requisitos técnicos</h2>
        <ul>
          {resultado.requisitosTecnicos.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Critérios de desclassificação</h2>
        <ul>
          {resultado.criteriosDesclassificacao.map((c, i) => (
            <li key={i}>
              <span className="badge">{c.gravidade}</span> {c.descricao}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Sugestão de preço base</h2>
        <p>
          {resultado.sugestaoPrecoBase.valor
            ? resultado.sugestaoPrecoBase.valor.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })
            : "Não foi possível estimar"}
        </p>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>{resultado.sugestaoPrecoBase.justificativa}</p>
      </section>

      {resultado.riscos.length > 0 && (
        <section className="card">
          <h2>Pontos de atenção</h2>
          <ul>
            {resultado.riscos.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>
      )}

      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 24 }}>
        Análise gerada por IA (custo: US$ {Number(analise.custoApiUsd).toFixed(4)}) em{" "}
        {new Date(analise.createdAt).toLocaleString("pt-BR")}. Revise sempre o edital original antes
        de tomar decisões — a IA pode cometer erros de interpretação.
      </p>
    </main>
  );
}
