"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    await signIn("email", { email, redirect: false });
    setSent(true);
  }

  return (
    <main style={{ maxWidth: 400, margin: "80px auto", padding: 24 }}>
      <h1>Entrar no Licita SaaS</h1>

      {sent ? (
        <p>Enviamos um link de acesso para <strong>{email}</strong>. Confira sua caixa de entrada.</p>
      ) : (
        <form onSubmit={handleMagicLink} className="card">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: "100%", padding: 10, margin: "8px 0 16px" }}
          />
          <button type="submit" className="btn" style={{ width: "100%" }}>
            Enviar link de acesso
          </button>
        </form>
      )}

      <div style={{ margin: "16px 0", textAlign: "center", color: "var(--muted)" }}>ou</div>

      <button
        onClick={() => signIn("google")}
        className="btn"
        style={{ width: "100%", background: "#fff", color: "#111" }}
      >
        Entrar com Google
      </button>
    </main>
  );
}
