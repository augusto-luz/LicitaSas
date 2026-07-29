"use client";

import { useEffect, useState } from "react";

type Certidao = {
  id: string;
  tipo: string;
  numeroDocumento: string | null;
  dataVencimento: string;
  status: "VALIDA" | "VENCENDO" | "VENCIDA" | "NAO_CADASTRADA";
};

const STATUS_COLOR: Record<Certidao["status"], string> = {
  VALIDA: "#2fae60",
  VENCENDO: "#d9a441",
  VENCIDA: "#e05252",
  NAO_CADASTRADA: "#8b9bab",
};

const STATUS_LABEL: Record<Certidao["status"], string> = {
  VALIDA: "Válida",
  VENCENDO: "Vencendo em breve",
  VENCIDA: "Vencida",
  NAO_CADASTRADA: "Não cadastrada",
};

export default function CertidoesPage() {
  const [certidoes, setCertidoes] = useState<Certidao[]>([]);
  const [tipo, setTipo] = useState("");
  const [dataVencimento, setDataVencimento] = useState("");
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setLoading(true);
    const res = await fetch("/api/certidoes");
    const json = await res.json();
    setCertidoes(json.data ?? []);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    const res = await fetch("/api/certidoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo, dataVencimento }),
    });

    const json = await res.json();
    if (!res.ok) {
      setErro(json.message || "Erro ao cadastrar certidão.");
      return;
    }

    setTipo("");
    setDataVencimento("");
    carregar();
  }

  async function excluir(id: string) {
    await fetch(`/api/certidoes/${id}`, { method: "DELETE" });
    carregar();
  }

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>Certidões</h1>
      <p style={{ color: "var(--muted)" }}>
        Cadastre suas certidões para receber lembretes automáticos por e-mail antes do vencimento.
      </p>

      <form onSubmit={handleSubmit} className="card" style={{ display: "grid", gap: 10, marginBottom: 24 }}>
        <label>
          Tipo de certidão
          <input
            type="text"
            placeholder="ex: CND Federal, FGTS, Trabalhista…"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label>
          Data de vencimento
          <input
            type="date"
            value={dataVencimento}
            onChange={(e) => setDataVencimento(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        {erro && <p style={{ color: "#e05252" }}>{erro}</p>}
        <button type="submit" className="btn">
          Cadastrar certidão
        </button>
      </form>

      {loading ? (
        <p>Carregando…</p>
      ) : certidoes.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>Nenhuma certidão cadastrada ainda.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 10 }}>
          {certidoes.map((c) => (
            <li key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong>{c.tipo}</strong>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>
                  Vence em {new Date(c.dataVencimento).toLocaleDateString("pt-BR")}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  className="badge"
                  style={{ background: STATUS_COLOR[c.status], color: "#06210f" }}
                >
                  {STATUS_LABEL[c.status]}
                </span>
                <button onClick={() => excluir(c.id)} className="btn" style={{ background: "#e05252" }}>
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
