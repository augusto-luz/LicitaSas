/**
 * Promove um usuário existente a ADMIN + plano PREMIUM (acesso total, sem
 * depender do Stripe). Use isso para o dono/administrador da ferramenta.
 *
 * Pré-requisito: o usuário já precisa ter feito login pelo menos uma vez
 * (magic link ou Google) para existir na tabela `users`.
 *
 * Uso:
 *   npx tsx scripts/seed-admin.ts seuemail@dominio.com
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Uso: npx tsx scripts/seed-admin.ts <email>");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(
      `Usuário com e-mail "${email}" não encontrado. Faça login pelo menos uma vez antes de rodar este script.`
    );
    process.exit(1);
  }

  const atualizado = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN", plano: "PREMIUM", status: "ATIVO" },
  });

  await prisma.auditLog.create({
    data: { userId: atualizado.id, acao: "usuario_promovido_admin_via_script" },
  });

  console.log(`✅ ${email} agora é ADMIN com plano PREMIUM.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
