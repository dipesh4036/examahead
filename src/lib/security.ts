/**
 * Security utilities for ExamAhead
 * - Safe redirect validation (prevents open redirects)
 */

const SAFE_DEFAULT_REDIRECT = "/dashboard";

export function sanitizeCallbackUrl(
  rawUrl: string | null | undefined,
  fallback: string = SAFE_DEFAULT_REDIRECT
): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  // Only allow relative paths starting with single "/" (block "//evil.com", "https://...", "javascript:...")
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}
