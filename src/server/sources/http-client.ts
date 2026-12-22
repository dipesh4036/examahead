import { lookup } from "node:dns/promises";
import * as cheerio from "cheerio";

const GUJARATI_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"] as const;

/**
 * Normalizes Gujarati numerals (૦-૯) to ASCII (0-9) and applies NFC normalization.
 */
export function normalizeGujaratiText(input: string): string {
  let out = input.normalize("NFC");
  GUJARATI_DIGITS.forEach((digit, idx) => {
    out = out.replaceAll(digit, String(idx));
  });
  return out.replace(/\s+/g, " ").trim();
}

const CHALLENGE_MARKERS = [
  "cf-turnstile",
  "g-recaptcha",
  "hcaptcha",
  "verify you are human",
  "captcha",
];

export function hasAntiBotChallenge(html: string): boolean {
  const lower = html.toLowerCase();
  return CHALLENGE_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Extracts ASP.NET WebForms hidden postback fields (__VIEWSTATE, __EVENTVALIDATION, etc.).
 */
export function extractAspNetPostbackFields(html: string): Record<string, string> {
  const $ = cheerio.load(html);
  const fields: Record<string, string> = {};
  for (const name of [
    "__VIEWSTATE",
    "__VIEWSTATEGENERATOR",
    "__EVENTVALIDATION",
    "__EVENTTARGET",
    "__EVENTARGUMENT",
  ]) {
    const val = $(`input[name="${name}"]`).attr("value");
    if (val !== undefined) {
      fields[name] = val;
    }
  }
  return fields;
}

export interface ResilientFetchResult {
  ok: boolean;
  status: number;
  text: string;
  cookies: string[];
  blockedByChallenge: boolean;
  error?: string;
}

export async function fetchWithResilience(
  url: string,
  options?: {
    method?: "GET" | "POST";
    body?: string;
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxRetries?: number;
    rateLimitMs?: number;
    maxBytes?: number;
    dnsLookup?: (host: string) => Promise<{ address: string }[]>;
  }
): Promise<ResilientFetchResult> {
  const timeoutMs = options?.timeoutMs ?? 8000;
  const maxRetries = options?.maxRetries ?? 2;
  const rateLimitMs = options?.rateLimitMs ?? 250;
  const maxBytes = options?.maxBytes ?? 2 * 1024 * 1024;
  const resolveHost =
    options?.dnsLookup ?? ((host: string) => lookup(host, { all: true }));

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const backoff = rateLimitMs * 2 ** attempt;
      await new Promise((r) => setTimeout(r, backoff));
    }

    try {
      let currentUrl = url;
      let res: Response | null = null;

      for (let hops = 0; hops <= 3; hops++) {
        if (!isAllowedOfficialUrl(currentUrl)) {
          return {
            ok: false,
            status: 0,
            text: "",
            cookies: [],
            blockedByChallenge: false,
            error: "Blocked non-official or unsafe URL",
          };
        }

        try {
          const host = new URL(currentUrl).hostname;
          const records = await resolveHost(host);
          if (
            records.length === 0 ||
            records.some((r) => isPrivateOrInternalHost(r.address))
          ) {
            return {
              ok: false,
              status: 0,
              text: "",
              cookies: [],
              blockedByChallenge: false,
              error: "Blocked private/internal resolved IP",
            };
          }
        } catch {
          return {
            ok: false,
            status: 0,
            text: "",
            cookies: [],
            blockedByChallenge: false,
            error: "DNS resolution failed (fail-closed)",
          };
        }

        res = await fetch(currentUrl, {
          method: options?.method ?? "GET",
          body: options?.body,
          redirect: "manual",
          headers: {
            "User-Agent": "ExamAheadBot/0.9 (+https://examahead.vercel.app)",
            Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
            ...options?.headers,
          },
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get("location");
          if (!loc) {
            return {
              ok: false,
              status: res.status,
              text: "",
              cookies: [],
              blockedByChallenge: false,
              error: "Redirect without location",
            };
          }
          currentUrl = new URL(loc, currentUrl).toString();
          res = null;
          continue;
        }
        break;
      }

      if (!res) {
        return {
          ok: false,
          status: 0,
          text: "",
          cookies: [],
          blockedByChallenge: false,
          error: "Too many redirects",
        };
      }

      let text = "";
      if (res.body) {
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let totalBytes = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            totalBytes += value.byteLength;
            if (totalBytes > maxBytes) {
              await reader.cancel();
              return {
                ok: false,
                status: res.status,
                text: "",
                cookies: [],
                blockedByChallenge: false,
                error: "Response body exceeded maximum allowed size",
              };
            }
            chunks.push(value);
          }
        }
        text = Buffer.concat(chunks).toString("utf8");
      } else {
        text = (await res.text()).slice(0, maxBytes);
      }

      const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];

      if (hasAntiBotChallenge(text)) {
        return {
          ok: false,
          status: res.status,
          text: "",
          cookies,
          blockedByChallenge: true,
          error: "Blocked by CAPTCHA or anti-bot challenge",
        };
      }

      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          text,
          cookies,
          blockedByChallenge: false,
        };
      }

      if (res.status >= 400 && res.status < 500) {
        return {
          ok: false,
          status: res.status,
          text: "",
          cookies,
          blockedByChallenge: false,
          error: `HTTP ${res.status}`,
        };
      }
    } catch (err) {
      if (attempt === maxRetries) {
        return {
          ok: false,
          status: 0,
          text: "",
          cookies: [],
          blockedByChallenge: false,
          error: err instanceof Error ? err.message : "Network error",
        };
      }
    }
  }

  return {
    ok: false,
    status: 0,
    text: "",
    cookies: [],
    blockedByChallenge: false,
    error: "Exceeded retry budget",
  };
}

const ALLOWED_OFFICIAL_EXACT_HOSTS = new Set([
  "sebexam.org",
  "www.sebexam.org",
  "gsrtc.in",
  "www.gsrtc.in",
  "lrdgujarat2021.in",
  "www.lrdgujarat2021.in",
]);

export function isPrivateOrInternalHost(host: string): boolean {
  let h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h.startsWith("::ffff:")) {
    h = h.slice(7);
  }
  if (
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h === "0.0.0.0" ||
    h === "::" ||
    h === "::1" ||
    (h.includes(":") &&
      (h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")))
  ) {
    return true;
  }
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    ) {
      return true;
    }
  }
  return false;
}

/**
 * SSRF guard: only allow HTTPS requests to verified official Gujarat/Indian government domains.
 */
export function isAllowedOfficialUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || isPrivateOrInternalHost(host)) return false;

    if (host.endsWith(".gov.in") || host.endsWith(".nic.in")) {
      return true;
    }
    return ALLOWED_OFFICIAL_EXACT_HOSTS.has(host);
  } catch {
    return false;
  }
}

export interface SafePdfDownloadResult {
  ok: boolean;
  buffer?: Buffer;
  finalUrl?: string;
  error?: string;
}

/**
 * Streams an official PDF with per-redirect SSRF validation, byte cap during streaming,
 * Content-Type check, and %PDF- signature verification.
 */
export async function downloadOfficialPdfSafely(
  rawUrl: string,
  options?: {
    maxBytes?: number;
    timeoutMs?: number;
    dnsLookup?: (host: string) => Promise<{ address: string }[]>;
  }
): Promise<SafePdfDownloadResult> {
  const maxBytes = options?.maxBytes ?? 4 * 1024 * 1024;
  const timeoutMs = options?.timeoutMs ?? 12_000;
  const resolveHost =
    options?.dnsLookup ?? ((host: string) => lookup(host, { all: true }));

  let currentUrl = rawUrl;
  for (let hops = 0; hops <= 3; hops++) {
    if (!isAllowedOfficialUrl(currentUrl)) {
      return { ok: false, error: "Blocked non-official or unsafe URL" };
    }

    // Fail-closed DNS validation to prevent DNS rebinding / internal IP resolution
    try {
      const host = new URL(currentUrl).hostname;
      const records = await resolveHost(host);
      if (
        records.length === 0 ||
        records.some((r) => isPrivateOrInternalHost(r.address))
      ) {
        return { ok: false, error: "Blocked private/internal resolved IP" };
      }
    } catch {
      return { ok: false, error: "DNS resolution failed (fail-closed)" };
    }

    let res: Response;
    try {
      res = await fetch(currentUrl, {
        redirect: "manual",
        headers: {
          "User-Agent": "ExamAheadBot/1.0 (+https://examahead.vercel.app)",
          Accept: "application/pdf,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "PDF fetch error",
      };
    }

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return { ok: false, error: "Redirect without location" };
      currentUrl = new URL(loc, currentUrl).toString();
      continue;
    }

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (
      contentType &&
      !contentType.includes("application/pdf") &&
      !contentType.includes("application/octet-stream")
    ) {
      return { ok: false, error: `Unexpected content-type: ${contentType}` };
    }

    const contentLength = Number(res.headers.get("content-length") ?? "0");
    if (contentLength > maxBytes) {
      return { ok: false, error: "PDF exceeds maximum allowed size" };
    }

    if (!res.body) {
      return { ok: false, error: "Empty response body" };
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel();
            return { ok: false, error: "PDF stream exceeded size limit" };
          }
          chunks.push(value);
        }
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "PDF stream error",
      };
    }

    const buffer = Buffer.concat(chunks);
    if (buffer.length < 5 || buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return { ok: false, error: "Invalid PDF signature" };
    }

    return { ok: true, buffer, finalUrl: currentUrl };
  }

  return { ok: false, error: "Too many redirects" };
}
