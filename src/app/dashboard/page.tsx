import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as any).id as string;

  const [favoritos, dbUser] = await Promise.all([
    prisma.editalFavorito.findMany({
      where: { userId },
      include: { edital: true },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Seus editais</h1>
        <span className="badge">{dbUser?.role === "ADMIN" ? "Admin (acesso total)" : `Plano ${dbUser?.plano ?? "TRIAL"}`}</span>
      </header>

      {favoritos.length === 0 ? (
        <div className="card">
          <p>
            Nenhum edital salvo ainda. Configure seu{" "}
            <a href="/perfil">perfil de CNAEs e regiões</a> para começar a receber
            editais relevantes automaticamente.
          </p>
        </div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
          {favoritos.map((f) => (
            <li key={f.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{f.edital.orgao}</strong>
                <span className="badge">{f.status}</span>
              </div>
              <p style={{ color: "var(--muted)" }}>{f.edital.objeto.slice(0, 220)}</p>
              <a href={f.edital.linkOriginal} target="_blank" rel="noopener noreferrer">
                Ver edital completo →
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
