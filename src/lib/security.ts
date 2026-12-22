/**
 * Security utilities for ExamAhead:
 * - Strict URL-parsed same-origin redirect validation
 * - CSRF origin check for mutation APIs
 * - Bounded JSON body parser
 */

const SAFE_DEFAULT_REDIRECT = "/dashboard";
const DUMMY_ORIGIN = "https://examahead.local";

export function sanitizeCallbackUrl(
  rawUrl: string | null | undefined,
  fallback: string = SAFE_DEFAULT_REDIRECT
): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1024) return fallback;

  // Reject backslashes, control chars, encoded tricks, and non-local paths.
  if (
    trimmed.includes("\\") ||
    /[\x00-\x1f\x7f]/.test(trimmed) ||
    /%5c|%2f%2f|%2f%5c|%5c%2f/i.test(trimmed) ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, DUMMY_ORIGIN);
    if (parsed.origin !== DUMMY_ORIGIN) return fallback;
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return fallback;
    }
    // Never redirect back into auth entry/error loops.
    if (parsed.pathname === "/login" || parsed.pathname === "/auth/error") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Explicit alias for login callback sanitization. Kept separate for auditability;
 * behavior is identical to sanitizeCallbackUrl and remains fail-closed.
 */
export function sanitizeLoginCallbackUrl(
  rawUrl: string | null | undefined,
  fallback: string = SAFE_DEFAULT_REDIRECT
): string {
  return sanitizeCallbackUrl(rawUrl, fallback);
}

/**
 * Defense-in-depth CSRF check: verifies Origin (or Referer) matches Host on mutations.
 */
export function enforceSameOrigin(request: Request): boolean {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Reads and parses a JSON request body while enforcing a byte size limit.
 */
export async function readJsonWithLimit(
  request: Request,
  maxBytes = 65_536
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return { ok: false, status: 413, error: "Payload too large" };
  }

  try {
    const text = await request.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      return { ok: false, status: 413, error: "Payload too large" };
    }
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload" };
  }
}
