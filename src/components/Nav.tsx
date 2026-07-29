"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export function Nav() {
  const { data: session, status } = useSession();

  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "14px 24px",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <Link href="/" style={{ fontWeight: 700, textDecoration: "none", color: "var(--text)" }}>
        Licita SaaS
      </Link>

      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        {status === "authenticated" ? (
          <>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/analises">Análises</Link>
            <Link href="/regularizacao">Regularização</Link>
            <Link href="/certidoes">Certidões</Link>
            <Link href="/perfil">Perfil</Link>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="btn"
              style={{ padding: "6px 12px" }}
            >
              Sair
            </button>
          </>
        ) : (
          <>
            <Link href="/precos">Planos</Link>
            <Link href="/login" className="btn" style={{ padding: "6px 12px" }}>
              Entrar
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
