import { NextResponse } from "next/server";
import { getOptionalSessionUser, type AuthenticatedSessionUser } from "@/lib/dal";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/db";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin } from "@/lib/security";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { MaterialServiceError } from "@/server/materials/service";
import {
  ExamValidationError,
  QuotaExceededError,
} from "@/server/repositories/materials-repository";

export const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export function materialsJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

export async function requireMaterialsSession(options?: {
  requireOnboarded?: boolean;
  requireAdmin?: boolean;
  requireMutationOrigin?: Request;
  rateLimitKey?: string;
  rateLimitMax?: number;
}): Promise<
  | { ok: true; user: AuthenticatedSessionUser }
  | { ok: false; response: NextResponse }
> {
  if (options?.requireMutationOrigin && !enforceSameOrigin(options.requireMutationOrigin)) {
    return {
      ok: false,
      response: materialsJson({ error: "FORBIDDEN_ORIGIN" }, 403),
    };
  }

  const user = await getOptionalSessionUser();
  if (!user) {
    return {
      ok: false,
      response: materialsJson({ error: "UNAUTHORIZED" }, 401),
    };
  }

  if (options?.requireOnboarded && !user.onboardingCompleted) {
    return {
      ok: false,
      response: materialsJson({ error: "ONBOARDING_REQUIRED" }, 403),
    };
  }

  if (options?.requireAdmin) {
    const adminEmails = getAdminEmails();
    const isEmailAdmin =
      user.email !== null && adminEmails.includes(user.email.toLowerCase());
    let isDbAdmin = false;
    if (isDatabaseConfigured()) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true },
      });
      isDbAdmin = dbUser?.role === "admin";
    }
    if (!isDbAdmin && !isEmailAdmin) {
      return {
        ok: false,
        response: materialsJson({ error: "FORBIDDEN" }, 403),
      };
    }
  }

  if (options?.rateLimitKey) {
    const rl = await checkDistributedRateLimit(
      `${options.rateLimitKey}:${user.id}`,
      options.rateLimitMax ?? 30
    );
    if (!rl.allowed) {
      return {
        ok: false,
        response: materialsJson({ error: "RATE_LIMITED" }, 429),
      };
    }
  }

  return { ok: true, user };
}

export function requireFlaggedEnabled(
  kind: "enabled" | "uploadsEnabled" | "downloadsEnabled"
): NextResponse | null {
  if (!isDatabaseConfigured()) {
    return materialsJson({ error: "SERVICE_UNAVAILABLE" }, 503);
  }
  const flags = getMaterialsFeatureFlags();
  if (!flags[kind]) {
    return materialsJson({ error: "FEATURE_DISABLED" }, 503);
  }
  return null;
}

export function handleMaterialsError(err: unknown): NextResponse {
  if (err instanceof MaterialServiceError) {
    return materialsJson({ error: err.code, message: err.message }, err.status);
  }
  if (err instanceof QuotaExceededError) {
    return materialsJson({ error: err.code }, 429);
  }
  if (err instanceof ExamValidationError) {
    return materialsJson({ error: err.message }, 400);
  }
  return materialsJson({ error: "INTERNAL_ERROR" }, 500);
}
