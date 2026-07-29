"use client";

import { useEffect, useState } from "react";

type ItemChecklist = {
  chave: string;
  titulo: string;
  descricao: string;
  categoria: string;
  linkOficial?: string;
  status: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDO" | "NAO_APLICAVEL";
};

const CATEGORIA_LABEL: Record<string, string> = {
  cadastro: "Cadastro",
  fiscal: "Regularidade fiscal",
  trabalhista: "Trabalhista",
  juridico: "Jurídico/societário",
  tecnico: "Qualificação técnica",
};

export default function RegularizacaoPage() {
  const [itens, setItens] = useState<ItemChecklist[]>([]);
  const [progresso, setProgresso] = useState({ concluidos: 0, total: 0, percentual: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setLoading(true);
    const res = await fetch("/api/regularizacao");
    const json = await res.json();
    setItens(json.data ?? []);
    setProgresso(json.progresso ?? { concluidos: 0, total: 0, percentual: 0 });
    setLoading(false);
  }

  async function atualizarStatus(chave: string, status: ItemChecklist["status"]) {
    // Otimista: atualiza a UI antes da resposta do servidor
    setItens((prev) => prev.map((i) => (i.chave === chave ? { ...i, status } : i)));

    const res = await fetch("/api/regularizacao", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemChave: chave, status }),
    });

    if (res.ok) {
      const json = await res.json();
      // Recarrega o progresso agregado (mais simples que recalcular no client)
      const atualizado = await fetch("/api/regularizacao").then((r) => r.json());
      setProgresso(atualizado.progresso);
    }
  }

  if (loading) return <main style={{ padding: 24 }}>Carregando…</main>;

  const categorias = Array.from(new Set(itens.map((i) => i.categoria)));

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 24 }}>
      <h1>Checklist de regularização</h1>
      <p style={{ color: "var(--muted)" }}>
        Guia personalizado para sua empresa participar de licitações públicas, com base no porte
        cadastrado no seu perfil.
      </p>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <strong>Progresso</strong>
          <span>
            {progresso.concluidos} / {progresso.total} ({progresso.percentual}%)
          </span>
        </div>
        <div style={{ background: "var(--border)", height: 8, borderRadius: 4 }}>
          <div
            style={{
              width: `${progresso.percentual}%`,
              background: "var(--accent)",
              height: 8,
              borderRadius: 4,
              transition: "width 0.3s",
            }}
          />
        </div>
      </div>

      {categorias.map((cat) => (
        <section key={cat} style={{ marginBottom: 24 }}>
          <h2>{CATEGORIA_LABEL[cat] ?? cat}</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {itens
              .filter((i) => i.categoria === cat)
              .map((item) => (
                <div key={item.chave} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <strong style={{ textDecoration: item.status === "CONCLUIDO" ? "line-through" : "none" }}>
                        {item.titulo}
                      </strong>
                      <p style={{ color: "var(--muted)", fontSize: 14, margin: "4px 0" }}>{item.descricao}</p>
                      {item.linkOficial && (
                        <a href={item.linkOficial} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>
                          Acessar site oficial →
                        </a>
                      )}
                    </div>
                    <select
                      value={item.status}
                      onChange={(e) => atualizarStatus(item.chave, e.target.value as ItemChecklist["status"])}
                      style={{ height: 32, alignSelf: "start" }}
                    >
                      <option value="PENDENTE">Pendente</option>
                      <option value="EM_ANDAMENTO">Em andamento</option>
                      <option value="CONCLUIDO">Concluído</option>
                      <option value="NAO_APLICAVEL">Não aplicável</option>
                    </select>
                  </div>
                </div>
              ))}
          </div>
        </section>
      ))}
    </main>
  );
}
