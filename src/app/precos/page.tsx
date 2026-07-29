"use client";

import { useState } from "react";

const PLANOS = [
  {
    id: "LITE" as const,
    nome: "Lite",
    preco: "R$ 47/mês",
    descricao: "Curadoria até 3 CNAEs, notificações diárias",
    itens: ["Até 3 CNAEs monitorados", "Notificação diária por e-mail", "Dashboard de editais salvos"],
  },
  {
    id: "PRO" as const,
    nome: "Pro",
    preco: "R$ 147/mês",
    descricao: "Curadoria ilimitada + 10 análises com IA/mês",
    itens: ["CNAEs ilimitados", "10 análises de edital com IA/mês", "Checklist de regularização"],
    destaque: true,
  },
  {
    id: "PREMIUM" as const,
    nome: "Premium",
    preco: "R$ 297/mês",
    descricao: "Tudo + onboarding + suporte prioritário",
    itens: ["50 análises com IA/mês", "Onboarding guiado completo", "Suporte prioritário"],
  },
];

export default function PrecosPage() {
  const [loadingPlano, setLoadingPlano] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function assinar(plano: string) {
    setErro(null);
    setLoadingPlano(plano);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plano }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErro(json.message || "Não foi possível iniciar o checkout. Faça login primeiro.");
        return;
      }
      window.location.href = json.url;
    } catch {
      setErro("Erro de rede ao iniciar o checkout.");
    } finally {
      setLoadingPlano(null);
    }
  }

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <h1 style={{ textAlign: "center" }}>Planos</h1>
      {erro && <p style={{ color: "#e05252", textAlign: "center" }}>{erro}</p>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginTop: 24 }}>
        {PLANOS.map((p) => (
          <div
            key={p.id}
            className="card"
            style={{ border: p.destaque ? "2px solid var(--accent)" : undefined }}
          >
            <h2>{p.nome}</h2>
            <p style={{ fontSize: 24, fontWeight: 700 }}>{p.preco}</p>
            <p style={{ color: "var(--muted)" }}>{p.descricao}</p>
            <ul style={{ paddingLeft: 18 }}>
              {p.itens.map((item, i) => (
                <li key={i} style={{ marginBottom: 4 }}>{item}</li>
              ))}
            </ul>
            <button
              className="btn"
              style={{ width: "100%" }}
              onClick={() => assinar(p.id)}
              disabled={loadingPlano === p.id}
            >
              {loadingPlano === p.id ? "Redirecionando…" : `Assinar ${p.nome}`}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
