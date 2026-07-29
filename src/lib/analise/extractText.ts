import * as cheerio from "cheerio";

const MAX_CHARS = 60_000; // ~15k tokens - suficiente p/ maioria dos editais, controla custo

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  // pdf-parse é CJS; import dinâmico evita problemas de bundling no edge runtime
  const pdfParse = (await import("pdf-parse")).default;
  const data = await pdfParse(buffer);
  return truncate(data.text);
}

export async function extractTextFromUrl(url: string): Promise<string> {
  const parsed = new URL(url); // lança erro se a URL for inválida
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("URL inválida: apenas http/https são aceitos");
  }

  const res = await fetch(url, {
    headers: { "User-Agent": "LicitaSaaS-Bot/1.0 (+https://seudominio.com.br)" },
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    throw new Error(`Não foi possível acessar o link (${res.status})`);
  }

  const contentType = res.headers.get("content-type") || "";

  if (contentType.includes("application/pdf")) {
    const buffer = Buffer.from(await res.arrayBuffer());
    return extractTextFromPdfBuffer(buffer);
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  $("script, style, nav, footer, header").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  return truncate(text);
}

function truncate(text: string): string {
  return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
}
