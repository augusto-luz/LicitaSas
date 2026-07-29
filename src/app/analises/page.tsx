"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type AnaliseResumo = {
  id: string;
  createdAt: string;
  custoApiUsd: string;
  edital: { orgao: string; objeto: string };
};

export default function AnalisesPage() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [historico, setHistorico] = useState<AnaliseResumo[]>([]);

  useEffect(() => {
    fetch("/api/analises")
      .then((r) => r.json())
      .then((json) => setHistorico(json.data ?? []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErro(null);

    try {
      let res: Response;

      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        res = await fetch("/api/analises", { method: "POST", body: formData });
      } else {
        res = await fetch("/api/analises", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ linkExterno: link }),
        });
      }

      const json = await res.json();

      if (!res.ok) {
        setErro(json.message || "Falha ao processar análise.");
        return;
      }

      router.push(`/analises/${json.data.id}`);
    } catch {
      setErro("Erro de rede ao enviar a análise.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>Nova análise de edital</h1>

      <form onSubmit={handleSubmit} className="card" style={{ display: "grid", gap: 12 }}>
        <label>
          Link do edital
          <input
            type="url"
            placeholder="https://..."
            value={link}
            onChange={(e) => setLink(e.target.value)}
            disabled={!!file}
            style={{ width: "100%", padding: 10, marginTop: 4 }}
          />
        </label>

        <div style={{ textAlign: "center", color: "var(--muted)" }}>ou</div>

        <label>
          Upload de PDF
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={!!link}
            style={{ display: "block", marginTop: 4 }}
          />
        </label>

        {erro && <p style={{ color: "#e05252" }}>{erro}</p>}

        <button type="submit" className="btn" disabled={loading || (!link && !file)}>
          {loading ? "Analisando… (pode levar até 1 minuto)" : "Analisar com IA"}
        </button>
      </form>

      <h2 style={{ marginTop: 32 }}>Histórico</h2>
      {historico.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>Nenhuma análise realizada ainda.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
          {historico.map((a) => (
            <li key={a.id} className="card">
              <a href={`/analises/${a.id}`}>
                <strong>{a.edital.orgao}</strong> — {a.edital.objeto.slice(0, 100)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
