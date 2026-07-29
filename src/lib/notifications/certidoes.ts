import { Resend } from "resend";
import type { Certidao } from "@prisma/client";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendLembreteCertidao(to: string, certidoes: Certidao[]) {
  if (certidoes.length === 0) return;

  const itemsHtml = certidoes
    .map((c) => {
      const dias = Math.ceil(
        (new Date(c.dataVencimento).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      const situacao = dias < 0 ? `venceu há ${Math.abs(dias)} dia(s)` : `vence em ${dias} dia(s)`;
      return `<li style="margin-bottom:8px;"><strong>${escapeHtml(c.tipo)}</strong> — ${situacao} (${new Date(
        c.dataVencimento
      ).toLocaleDateString("pt-BR")})</li>`;
    })
    .join("");

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "Licita SaaS <no-reply@seudominio.com.br>",
    to,
    subject: `Atenção: ${certidoes.length} certidão(ões) vencendo ou vencida(s)`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
        <h2>Certidões que precisam de atenção</h2>
        <ul>${itemsHtml}</ul>
        <p>Acesse seu painel para renovar e manter sua empresa apta a participar de licitações.</p>
        <p style="font-size:12px;color:#666;">
          Você recebe este e-mail porque cadastrou certidões no Licita SaaS.
        </p>
      </div>
    `,
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
