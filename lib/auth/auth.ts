import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { isSessionExpiredByInactivity } from "@/lib/auth/session-policy";
import {
  getLockoutState,
  registerFailedAttempt,
  registerSuccessfulAttempt,
} from "@/lib/auth/lockout";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) {
          return null;
        }

        const now = new Date();
        const admin = await prisma.admin.findUnique({ where: { email } });
        if (!admin) {
          return null;
        }

        const lockState = getLockoutState(now, {
          failedAttempts: admin.failedLoginAttempts,
          lockoutUntil: admin.lockoutUntil,
        });

        if (lockState.locked) {
          return null;
        }

        if (lockState.lockoutUntil === null && admin.lockoutUntil !== null) {
          await prisma.admin.update({
            where: { id: admin.id },
            data: { failedLoginAttempts: 0, lockoutUntil: null },
          });
        }

        const valid = await verifyPassword(password, admin.passwordHash);
        if (!valid) {
          const next = registerFailedAttempt(now, lockState);
          await prisma.admin.update({
            where: { id: admin.id },
            data: {
              failedLoginAttempts: next.failedAttempts,
              lockoutUntil: next.lockoutUntil,
            },
          });
          return null;
        }

        const reset = registerSuccessfulAttempt();
        if (admin.failedLoginAttempts !== 0 || admin.lockoutUntil !== null) {
          await prisma.admin.update({
            where: { id: admin.id },
            data: {
              failedLoginAttempts: reset.failedAttempts,
              lockoutUntil: reset.lockoutUntil,
            },
          });
        }

        return {
          id: admin.id,
          email: admin.email,
          name: admin.name ?? undefined,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/admin/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      const now = new Date();

      if (user?.id) {
        token.sub = user.id;
        token.email = user.email;
        token.name = user.name;
        token.lastActivityAt = now.getTime();
        return token;
      }

      const lastMs =
        typeof token.lastActivityAt === "number" ? token.lastActivityAt : NaN;
      if (!Number.isFinite(lastMs)) {
        return null;
      }

      const last = new Date(lastMs);
      if (isSessionExpiredByInactivity(now, last)) {
        // Mantener marca de tiempo para que los guards detecten expiración,
        // pero invalidar identidad para que la sesión no siga activa.
        delete token.sub;
        return token;
      }

      token.lastActivityAt = now.getTime();
      return token;
    },
    async session({ session, token }) {
      if (!token) return session;
      if (!session.user) {
        session.user = {} as typeof session.user;
      }
      if (typeof token.sub === "string") {
        session.user.id = token.sub;
      }
      if (typeof token.email === "string") session.user.email = token.email;
      if (typeof token.name === "string") session.user.name = token.name;
      (session as { lastActivityAt?: Date }).lastActivityAt =
        typeof token.lastActivityAt === "number"
          ? new Date(token.lastActivityAt)
          : undefined;
      return session;
    },
  },
  trustHost: true,
});
