import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured, isGoogleOAuthConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      onboardingCompleted: boolean;
    };
  }

  interface User {
    onboardingCompleted?: boolean;
  }
}

const isProductionRuntime =
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost:
    process.env.NODE_ENV !== "production" ||
    Boolean(
      process.env.VERCEL ||
        process.env.AUTH_URL ||
        process.env.AUTH_TRUST_HOST === "true"
    ),
  adapter: isDatabaseConfigured() ? PrismaAdapter(prisma) : undefined,
  session: {
    strategy: isDatabaseConfigured() ? "database" : "jwt",
  },
  secret: process.env.AUTH_SECRET,
  providers: isGoogleOAuthConfigured()
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID!,
          clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        }),
      ]
    : [],
  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
  callbacks: {
    async signIn({ user }) {
      if (
        isProductionRuntime &&
        (!isDatabaseConfigured() || !process.env.AUTH_SECRET)
      ) {
        return false;
      }

      const { publicRegistrationEnabled } = getProductionFeatureControls();
      if (!publicRegistrationEnabled) {
        const email = user.email?.trim();
        if (!email || !isDatabaseConfigured()) {
          return "/auth/error?error=RegistrationDisabled";
        }

        try {
          const existingUser = await prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
            select: { id: true },
          });
          if (!existingUser) {
            return "/auth/error?error=RegistrationDisabled";
          }
        } catch {
          return "/auth/error?error=RegistrationDisabled";
        }
      }

      return true;
    },
    async session({ session, user, token }) {
      if (session.user) {
        session.user.id = user?.id ?? token?.sub ?? "";
        session.user.onboardingCompleted = Boolean(
          user?.onboardingCompleted ?? false
        );
      }
      return session;
    },
  },
});
