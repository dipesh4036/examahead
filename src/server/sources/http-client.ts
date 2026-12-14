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
  }
): Promise<ResilientFetchResult> {
  const timeoutMs = options?.timeoutMs ?? 8000;
  const maxRetries = options?.maxRetries ?? 2;
  const rateLimitMs = options?.rateLimitMs ?? 250;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const backoff = rateLimitMs * 2 ** attempt;
      await new Promise((r) => setTimeout(r, backoff));
    }

    try {
      const res = await fetch(url, {
        method: options?.method ?? "GET",
        body: options?.body,
        headers: {
          "User-Agent": "ExamAheadBot/0.9 (+https://examahead.vercel.app)",
          Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
          ...options?.headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      const text = await res.text();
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

const ALLOWED_OFFICIAL_DOMAINS = [
  ".gov.in",
  ".nic.in",
  "sebexam.org",
  "gsrtc.in",
  "lrdgujarat2021.in",
];

/**
 * SSRF guard: only allow HTTPS requests to verified official Gujarat/Indian government domains.
 */
export function isAllowedOfficialUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_OFFICIAL_DOMAINS.some(
      (domain) =>
        host === domain.replace(/^\./, "") || host.endsWith(domain),
    );
  } catch {
    return false;
  }
}
