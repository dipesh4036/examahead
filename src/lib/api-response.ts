import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isDomainError } from "@/lib/errors";
import { logEvent } from "@/lib/logger";

export function apiOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function apiError(err: unknown, contextEvent = "api.error"): NextResponse {
  if (isDomainError(err)) {
    return NextResponse.json(
      {
        ok: false,
        error: err.message,
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      },
      { status: err.statusCode }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        issues: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  logEvent("error", contextEvent, {
    error: err instanceof Error ? err.message : "Unknown error",
  });

  return NextResponse.json(
    {
      ok: false,
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
