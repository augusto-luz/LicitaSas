"use client";

import { useEffect, useState } from "react";

const PORTES = [
  { value: "MEI", label: "MEI" },
  { value: "ME", label: "Microempresa (ME)" },
  { value: "EPP", label: "Empresa de Pequeno Porte (EPP)" },
  { value: "MEDIO", label: "Médio porte" },
  { value: "GRANDE", label: "Grande porte" },
];

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
];

export default function PerfilPage() {
  const [form, setForm] = useState({
    name: "",
    cnpj: "",
    telefone: "",
    cnaesTexto: "", // input como texto "6201501, 6202300" -> convertido em array no submit
    regiao: [] as string[],
    raioAtuacaoKm: "",
    porte: "ME",
    consentimentoLgpd: false,
  });
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    fetch("/api/perfil")
      .then((r) => r.json())
      .then((data) => {
        setForm((f) => ({
          ...f,
          name: data.name ?? "",
          cnpj: data.cnpj ?? "",
          telefone: data.telefone ?? "",
          cnaesTexto: (data.cnaes ?? []).join(", "),
          regiao: data.regiao ?? [],
          raioAtuacaoKm: data.raioAtuacaoKm ? String(data.raioAtuacaoKm) : "",
          porte: data.porte ?? "ME",
          consentimentoLgpd: !!data.cnpj, // se já tem cnpj salvo, já consentiu antes
        }));
      })
      .finally(() => setLoading(false));
  }, []);

  function toggleUf(uf: string) {
    setForm((f) => ({
      ...f,
      regiao: f.regiao.includes(uf) ? f.regiao.filter((u) => u !== uf) : [...f.regiao, uf],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(false);
    setSalvando(true);

    const payload = {
      name: form.name,
      cnpj: form.cnpj.replace(/\D/g, ""),
      telefone: form.telefone.replace(/\D/g, ""),
      cnaes: form.cnaesTexto
        .split(",")
        .map((c) => c.trim().replace(/\D/g, ""))
        .filter(Boolean),
      regiao: form.regiao,
      raioAtuacaoKm: form.raioAtuacaoKm ? Number(form.raioAtuacaoKm) : undefined,
      porte: form.porte,
      consentimentoLgpd: form.consentimentoLgpd,
    };

    try {
      const res = await fetch("/api/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setErro(json.message || "Verifique os campos e tente novamente.");
        return;
      }
      setSucesso(true);
    } catch {
      setErro("Erro de rede ao salvar o perfil.");
    } finally {
      setSalvando(false);
    }
  }

  if (loading) return <main style={{ padding: 24 }}>Carregando…</main>;

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>Perfil da empresa</h1>
      <p style={{ color: "var(--muted)" }}>
        Usado para personalizar a curadoria de editais e o checklist de regularização.
      </p>

      <form onSubmit={handleSubmit} className="card" style={{ display: "grid", gap: 14 }}>
        <label>
          Nome / Razão social
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>

        <label>
          CNPJ
          <input
            type="text"
            required
            placeholder="00000000000000"
            value={form.cnpj}
            onChange={(e) => setForm((f) => ({ ...f, cnpj: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>

        <label>
          Telefone (com DDD)
          <input
            type="text"
            required
            placeholder="11999999999"
            value={form.telefone}
            onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>

        <label>
          CNAEs de interesse (separados por vírgula)
          <input
            type="text"
            required
            placeholder="6201501, 6202300"
            value={form.cnaesTexto}
            onChange={(e) => setForm((f) => ({ ...f, cnaesTexto: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>

        <div>
          <span>Regiões de interesse (UF)</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {UFS.map((uf) => (
              <button
                type="button"
                key={uf}
                onClick={() => toggleUf(uf)}
                className="badge"
                style={{
                  cursor: "pointer",
                  background: form.regiao.includes(uf) ? "var(--accent)" : "var(--border)",
                  color: form.regiao.includes(uf) ? "#06210f" : "var(--muted)",
                  border: "none",
                }}
              >
                {uf}
              </button>
            ))}
          </div>
        </div>

        <label>
          Raio de atuação (km, opcional)
          <input
            type="number"
            min={1}
            value={form.raioAtuacaoKm}
            onChange={(e) => setForm((f) => ({ ...f, raioAtuacaoKm: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>

        <label>
          Porte da empresa
          <select
            value={form.porte}
            onChange={(e) => setForm((f) => ({ ...f, porte: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          >
            {PORTES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={form.consentimentoLgpd}
            onChange={(e) => setForm((f) => ({ ...f, consentimentoLgpd: e.target.checked }))}
          />
          <span>
            Li e concordo com os <a href="/termos">termos de uso</a> e a{" "}
            <a href="/privacidade">política de privacidade</a>.
          </span>
        </label>

        {erro && <p style={{ color: "#e05252" }}>{erro}</p>}
        {sucesso && <p style={{ color: "var(--accent)" }}>Perfil salvo com sucesso.</p>}

        <button type="submit" className="btn" disabled={salvando || !form.consentimentoLgpd}>
          {salvando ? "Salvando…" : "Salvar perfil"}
        </button>
      </form>
    </main>
  );
}
