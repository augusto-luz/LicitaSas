import { Resend } from "resend";
import type { Edital } from "@prisma/client";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEditaisDiarios(to: string, editais: Edital[]) {
  if (editais.length === 0) return;

  const itemsHtml = editais
    .slice(0, 20) // limita o tamanho do e-mail
    .map(
      (e) => `
      <li style="margin-bottom:12px;">
        <strong>${escapeHtml(e.orgao)}</strong> (${escapeHtml(e.uf)}) — ${escapeHtml(e.modalidade)}<br/>
        ${escapeHtml(e.objeto.slice(0, 200))}${e.objeto.length > 200 ? "…" : ""}<br/>
        <a href="${e.linkOriginal}" target="_blank" rel="noopener noreferrer">Ver edital completo</a>
      </li>`
    )
    .join("");

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "Licita SaaS <no-reply@seudominio.com.br>",
    to,
    subject: `${editais.length} novo(s) edital(is) relevante(s) para sua empresa`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
        <h2>Editais que combinam com seu perfil</h2>
        <ul style="list-style:none;padding:0;">${itemsHtml}</ul>
        <p style="font-size:12px;color:#666;">
          Você recebe este e-mail porque configurou notificações no Licita SaaS.
          Para ajustar suas preferências ou excluir sua conta, acesse seu painel.
        </p>
      </div>
    `,
  });
}

/** Escapa HTML básico para evitar injeção no template de e-mail (dados vêm de fontes externas) */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
