import { PrismaAdapter } from "@auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import EmailProvider from "next-auth/providers/email";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/db";

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCK_MINUTES = 15;

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 15 * 60, // 15 minutos - sessão curta conforme especificação
  },
  jwt: {
    maxAge: 15 * 60,
  },
  providers: [
    EmailProvider({
      server: process.env.EMAIL_SERVER,
      from: process.env.EMAIL_FROM,
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user }) {
      // Bloqueio temporário por brute force (checado também nas rotas de API sensíveis;
      // aqui cobrimos o fluxo de login em si)
      const dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
      if (dbUser?.loginLockedUntil && dbUser.loginLockedUntil > new Date()) {
        return false; // login bloqueado temporariamente
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        token.role = dbUser?.role ?? "TRIAL";
        token.plano = dbUser?.plano ?? "TRIAL";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.sub;
        (session.user as any).role = token.role;
        (session.user as any).plano = token.plano;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      await prisma.user.update({
        where: { id: user.id },
        data: { loginFailedCount: 0, loginLockedUntil: null, lastActiveAt: new Date() },
      });
      await prisma.auditLog.create({
        data: { userId: user.id, acao: "login_success" },
      });
    },
  },
};

/**
 * Registra uma tentativa de login falha e aplica bloqueio temporário
 * após LOGIN_MAX_ATTEMPTS falhas em uma janela — usado nas rotas de
 * credenciais/API que não passam pelos providers padrão do NextAuth
 * (ex: endpoints internos, se adicionados no futuro).
 */
export async function registerFailedLogin(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;

  const attempts = user.loginFailedCount + 1;
  const shouldLock = attempts >= LOGIN_MAX_ATTEMPTS;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      loginFailedCount: shouldLock ? 0 : attempts,
      loginLockedUntil: shouldLock
        ? new Date(Date.now() + LOGIN_LOCK_MINUTES * 60 * 1000)
        : user.loginLockedUntil,
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, acao: "login_failed", detalhes: { attempts } },
  });
}
