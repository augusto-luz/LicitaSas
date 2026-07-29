import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "64px 24px" }}>
      <section style={{ textAlign: "center", marginBottom: 48 }}>
        <h1 style={{ fontSize: 40, marginBottom: 12 }}>
          Encontre e analise licitações públicas sem perder tempo
        </h1>
        <p style={{ fontSize: 18, color: "var(--muted)", maxWidth: 600, margin: "0 auto 24px" }}>
          Curadoria automática de editais por CNAE e região, análise de documentos com IA e
          checklist de regularização — tudo em um só lugar.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Link href="/precos" className="btn">
            Ver planos
          </Link>
          <Link href="/login" className="btn" style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text)" }}>
            Entrar
          </Link>
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        <div className="card">
          <h3>Curadoria diária</h3>
          <p style={{ color: "var(--muted)" }}>
            Editais do ComprasNet/PNCP filtrados pelos CNAEs e regiões da sua empresa, direto no
            seu e-mail (ou WhatsApp).
          </p>
        </div>
        <div className="card">
          <h3>Análise com IA</h3>
          <p style={{ color: "var(--muted)" }}>
            Envie o PDF ou link do edital e receba prazos, documentos exigidos e sugestão de preço
            base em minutos.
          </p>
        </div>
        <div className="card">
          <h3>Regularização guiada</h3>
          <p style={{ color: "var(--muted)" }}>
            Checklist personalizado pelo porte da sua empresa e lembretes automáticos de
            vencimento de certidões.
          </p>
        </div>
      </section>
    </main>
  );
}
