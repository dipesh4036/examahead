import * as cheerio from "cheerio";
import {
  extractAspNetPostbackFields,
  fetchWithResilience,
  normalizeGujaratiText,
} from "@/server/sources/http-client";
import type {
  RawDiscoveredItem,
  SourceAdapter,
  SourceCode,
  SourceDiscoveryResult,
} from "@/server/sources/types";

const AD_NO_REGEX =
  /((?:GPSC|GSSSB|GPSSB|GPRB)\/\d{4,6}\/\d{1,4}|\d{1,4}\/\d{4}(?:-\d{2})?|RC\/\d+\/\d{4})/i;

const BOILERPLATE_TITLE_PATTERNS = [
  /^recruitment rules/i,
  /^rules\s*&\s*notifications/i,
  /^one time registration/i,
  /^frequently asked questions/i,
  /^faq$/i,
  /^online application$/i,
  /^regarding reservation$/i,
  /^call letter$/i,
  /^exam center$/i,
  /^answer key$/i,
  /^application scrutiny$/i,
  /^exam schedule$/i,
  /^advertisement calendar$/i,
  /^વધુ વાંચો/i,
  /^ઉમેદવારો માટેની સુચનાઓ$/i,
  /experience certificate/i,
  /transaction charge/i,
  /educational visit/i,
  /meet hon'ble chairman/i,
  /willing to work as scribe/i,
  /help desk numbers/i,
  /^apply now$/i,
  /^duplicate marksheet/i,
];

function isBoilerplateTitle(title: string): boolean {
  const trimmed = title.trim();
  if (trimmed.length < 8) return true;
  return BOILERPLATE_TITLE_PATTERNS.some((re) => re.test(trimmed));
}

export type ClassifiedDocumentKind =
  | "recruitment"
  | "corrigendum"
  | "result"
  | "admit_card"
  | "answer_key"
  | "syllabus"
  | "notice";

export function classifyDocumentKind(text: string): ClassifiedDocumentKind {
  const lower = text.toLowerCase();
  if (
    lower.includes("corrigendum") ||
    lower.includes("સુધારા") ||
    lower.includes("શુદ્ધિપત્ર")
  ) {
    return "corrigendum";
  }
  if (lower.includes("answer key") || lower.includes("response sheet")) {
    return "answer_key";
  }
  if (lower.includes("admit card") || lower.includes("call letter")) {
    return "admit_card";
  }
  if (lower.includes("syllabus") || lower.includes("exam syallbus")) {
    return "syllabus";
  }
  if (
    lower.includes("result") ||
    lower.includes("merit list") ||
    lower.includes("selection list") ||
    lower.includes("સિલેકશન લીસ્ટ") ||
    lower.includes("પરિણામ")
  ) {
    return "result";
  }
  if (
    lower.includes("advertisement") ||
    lower.includes("direct recruitment") ||
    lower.includes("advt") ||
    lower.includes("જાહેરાત") ||
    lower.includes("ભરતી")
  ) {
    return "recruitment";
  }
  return "notice";
}

export function classifyItemKind(
  text: string,
): RawDiscoveredItem["kind"] {
  const lower = normalizeGujaratiText(text).toLowerCase();
  if (
    lower.includes("ineligibility list") ||
    lower.includes("eligibility list") ||
    lower.includes("provisional") ||
    lower.includes("recommendation") ||
    lower.includes("waiting list") ||
    lower.includes("selection list") ||
    lower.includes("સિલેકશન લીસ્ટ") ||
    lower.includes("final stage") ||
    lower.includes("final result") ||
    lower.includes("docu. veri.") ||
    lower.includes("document upload") ||
    lower.includes("પ્રમાણપત્ર ચકાસણી") ||
    lower.includes("ડોક્યુમેન્ટ") ||
    lower.includes("counselling") ||
    lower.includes("scrutiny") ||
    lower.includes("interview") ||
    lower.includes("mains written examination schedule") ||
    lower.includes("date of mains") ||
    lower.includes("practical (skill) test") ||
    lower.includes("call letter") ||
    lower.includes("admit card") ||
    lower.includes("important notice") ||
    lower.includes("exam syallbus") ||
    lower.includes("exam syllabus") ||
    lower.includes("answer key") ||
    lower.includes("response sheet") ||
    lower.includes("opt-out") ||
    lower.includes("opt – out") ||
    lower.includes("સ્વૈચ્છિક પરત ખેંચવા") ||
    lower.includes("common guidlines") ||
    lower.includes("guidelines") ||
    lower.includes("centre") ||
    lower.includes("result") ||
    lower.includes("પરિણામ") ||
    lower.includes("કાર્યક્રમ") ||
    lower.includes("ફેરફાર") ||
    lower.includes("અગત્યની સૂચના") ||
    lower.includes("કેન્દ્ર") ||
    lower.includes("કેન્‍દ્ર") ||
    lower.includes("પરીક્ષા")
  ) {
    return "update";
  }
  if (
    lower.includes("corrigendum") ||
    lower.includes("સુધારા") ||
    lower.includes("શુદ્ધિપત્ર") ||
    lower.includes("અરજી સમયગાળો લંબાવવા") ||
    lower.includes("જગ્યામાં વધારો")
  ) {
    return "corrigendum";
  }
  if (
    lower.includes("detailed advertisement") ||
    lower.startsWith("advertisement -") ||
    lower.includes("direct recruitment") ||
    lower.includes("advt. no.") ||
    lower.includes("જાહેરાત")
  ) {
    return "recruitment";
  }
  if (
    lower.includes("syllabus") ||
    lower.includes("schedule") ||
    lower.includes("list") ||
    lower.includes("result") ||
    lower.includes("admit") ||
    lower.includes("document") ||
    lower.includes("લીસ્ટ") ||
    lower.includes("પરિણામ")
  ) {
    return "update";
  }
  return "recruitment";
}

function parseDdMmYyyyToIso(raw: string): string | null {
  const match = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function parseOjasAdvtTable(
  html: string,
  sourceCode: SourceCode,
  listingUrl: string,
  defaultAuthorityCode: string,
): RawDiscoveredItem[] {
  const $ = cheerio.load(html);
  const items: RawDiscoveredItem[] = [];

  $("table tr")
    .slice(1)
    .each((_, tr) => {
      const tds = $(tr)
        .find("td")
        .map((__, td) => normalizeGujaratiText($(td).text()))
        .get();
      if (tds.length < 3) return;
      const adNo = tds[0];
      const title = tds[1];
      const endsOn = tds[2] || "";
      if (!adNo || !title || adNo.toLowerCase().includes("advt no")) return;

      const prefix = adNo.split("/")[0]?.toUpperCase();
      const authorityCode =
        prefix === "GPSC" ||
        prefix === "GSSSB" ||
        prefix === "GPSSB" ||
        prefix === "GPRB"
          ? prefix
          : defaultAuthorityCode;

      items.push({
        sourceCode,
        adNumber: adNo,
        title: title.slice(0, 220),
        authorityCode,
        listingUrl,
        pdfUrl: null,
        htmlDeadlineText: parseDdMmYyyyToIso(endsOn) ?? (endsOn || null),
        kind: "recruitment",
        discoveredAtIso: new Date().toISOString(),
      });
    });

  return items;
}

const ojasAdapter: SourceAdapter = {
  code: "OJAS",
  name: "OJAS Gujarat",
  priority: 1,
  baseUrl: "https://ojas.gujarat.gov.in/AdvtList.aspx?type=lCxUjNjnTp8=",
  async discover(): Promise<SourceDiscoveryResult> {
    const res = await fetchWithResilience(this.baseUrl, { timeoutMs: 10000 });
    if (!res.ok) {
      return {
        sourceCode: "OJAS",
        ok: false,
        items: [],
        blockedByChallenge: res.blockedByChallenge,
        error: res.error,
      };
    }

    const items: RawDiscoveredItem[] = [];
    const seen = new Set<string>();
    const $ = cheerio.load(res.text);
    const selectName = $("select").attr("name") || "ddlDept";
    const postbackFields = extractAspNetPostbackFields(res.text);
    $("input[type=hidden]").each((_, el) => {
      const name = $(el).attr("name");
      if (name && !(name in postbackFields)) {
        postbackFields[name] = $(el).attr("value") ?? "";
      }
    });
    const cookieHeader = res.cookies.map((c) => c.split(";")[0]).join("; ");

    // Fetch active advertisements for GSSSB (2), GPRB (112), SPIPA (26) via WebForms postback
    for (const deptId of ["2", "112", "26"]) {
      try {
        const body = new URLSearchParams({
          ...postbackFields,
          __EVENTTARGET: selectName,
          __EVENTARGUMENT: "",
          [selectName]: deptId,
        });
        const postRes = await fetch(this.baseUrl, {
          method: "POST",
          headers: {
            "User-Agent": "Mozilla/5.0",
            "Content-Type": "application/x-www-form-urlencoded",
            ...(cookieHeader ? { Cookie: cookieHeader } : {}),
            Referer: this.baseUrl,
          },
          body: body.toString(),
          signal: AbortSignal.timeout(8000),
        });
        if (postRes.ok) {
          const postHtml = await postRes.text();
          for (const row of parseOjasAdvtTable(
            postHtml,
            "OJAS",
            this.baseUrl,
            deptId === "112" ? "GPRB" : deptId === "2" ? "GSSSB" : "OJAS",
          )) {
            const key = `${row.authorityCode}:${row.adNumber}`;
            if (!seen.has(key)) {
              seen.add(key);
              items.push(row);
            }
          }
        }
      } catch {
        // Continue other departments
      }
    }

    return {
      sourceCode: "OJAS",
      ok: true,
      items: items.slice(0, 25),
    };
  },
};

const gpscAdapter: SourceAdapter = {
  code: "GPSC",
  name: "Gujarat Public Service Commission",
  priority: 1,
  baseUrl: "https://gpsc.gujarat.gov.in/",
  async discover(): Promise<SourceDiscoveryResult> {
    const res = await fetchWithResilience(this.baseUrl, { timeoutMs: 10000 });
    if (!res.ok) {
      return {
        sourceCode: "GPSC",
        ok: false,
        items: [],
        blockedByChallenge: res.blockedByChallenge,
        error: res.error,
      };
    }

    const $ = cheerio.load(res.text);
    const items: RawDiscoveredItem[] = [];
    const seen = new Set<string>();

    // Pair /newseventdetail links with their sibling ATTACHMENT PDF link
    $("a[href*='newseventdetail']").each((_, el) => {
      const title = normalizeGujaratiText($(el).text());
      if (isBoilerplateTitle(title)) return;
      if (/^recruitment rules\s*-/i.test(title)) return;

      const parent = $(el).parent().parent();
      const attachmentHref = parent
        .find("a[href*='AdvertismentDocument'], a[href$='.pdf']")
        .first()
        .attr("href");
      const pdfUrl = attachmentHref
        ? new URL(attachmentHref, this.baseUrl).toString()
        : null;
      const adMatch = title.match(AD_NO_REGEX);
      const dedupeKey = `${adMatch?.[1] ?? ""}:${pdfUrl ?? title}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      items.push({
        sourceCode: "GPSC",
        adNumber: adMatch ? adMatch[1] : null,
        title: title.slice(0, 220),
        authorityCode: "GPSC",
        listingUrl: this.baseUrl,
        pdfUrl,
        htmlDeadlineText: null,
        kind: classifyItemKind(title),
        discoveredAtIso: new Date().toISOString(),
      });
    });

    return {
      sourceCode: "GPSC",
      ok: true,
      items: items.slice(0, 25),
    };
  },
};

const gpscOjasAdapter: SourceAdapter = {
  code: "GPSC_OJAS",
  name: "GPSC OJAS Portal",
  priority: 1,
  baseUrl: "https://gpsc-ojas.gujarat.gov.in/AdvtList.aspx?type=lCxUjNjnTp8=",
  async discover(): Promise<SourceDiscoveryResult> {
    const [advtRes, homeRes] = await Promise.all([
      fetchWithResilience(this.baseUrl, { timeoutMs: 8000 }),
      fetchWithResilience("https://gpsc-ojas.gujarat.gov.in", {
        timeoutMs: 8000,
      }),
    ]);

    if (!advtRes.ok && !homeRes.ok) {
      return {
        sourceCode: "GPSC_OJAS",
        ok: false,
        items: [],
        blockedByChallenge: advtRes.blockedByChallenge,
        error: advtRes.error ?? homeRes.error,
      };
    }

    const items: RawDiscoveredItem[] = [];
    const seen = new Set<string>();

    if (advtRes.ok) {
      for (const row of parseOjasAdvtTable(
        advtRes.text,
        "GPSC_OJAS",
        this.baseUrl,
        "GPSC",
      )) {
        const key = `${row.adNumber ?? row.title}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push(row);
        }
      }
    }

    if (homeRes.ok) {
      const $ = cheerio.load(homeRes.text);
      $("a[href*='AdvtDetailFiles']").each((_, el) => {
        const title = normalizeGujaratiText($(el).text());
        const href = $(el).attr("href")?.trim();
        if (!href || isBoilerplateTitle(title)) return;
        const pdfUrl = new URL(href, "https://gpsc-ojas.gujarat.gov.in").toString();
        if (seen.has(pdfUrl)) return;
        seen.add(pdfUrl);

        const adMatch = title.match(AD_NO_REGEX);
        items.push({
          sourceCode: "GPSC_OJAS",
          adNumber: adMatch ? adMatch[1] : null,
          title: title.slice(0, 220),
          authorityCode: "GPSC",
          listingUrl: "https://gpsc-ojas.gujarat.gov.in",
          pdfUrl,
          htmlDeadlineText: null,
          kind: classifyItemKind(title),
          discoveredAtIso: new Date().toISOString(),
        });
      });
    }

    return {
      sourceCode: "GPSC_OJAS",
      ok: true,
      items: items.slice(0, 25),
    };
  },
};

const gsssbAdapter: SourceAdapter = {
  code: "GSSSB",
  name: "Gujarat Subordinate Service Selection Board",
  priority: 1,
  baseUrl: "https://gsssb.gujarat.gov.in/Notification",
  async discover(): Promise<SourceDiscoveryResult> {
    const pageRes = await fetchWithResilience(this.baseUrl, { timeoutMs: 10000 });
    if (!pageRes.ok) {
      return {
        sourceCode: "GSSSB",
        ok: false,
        items: [],
        blockedByChallenge: pageRes.blockedByChallenge,
        error: pageRes.error,
      };
    }

    const $ = cheerio.load(pageRes.text);
    const token = String($("input[name=AntiforgeryFieldname]").val() ?? "");
    if (!token) {
      return {
        sourceCode: "GSSSB",
        ok: false,
        items: [],
        error: "Missing GSSSB antiforgery token",
      };
    }

    const cookieHeader = pageRes.cookies.map((c) => c.split(";")[0]).join("; ");

    try {
      const postRes = await fetch(
        "https://gsssb.gujarat.gov.in/SearchNotificationResult",
        {
          method: "POST",
          headers: {
            "User-Agent": "Mozilla/5.0",
            "Content-Type": "application/x-www-form-urlencoded",
            ...(cookieHeader ? { Cookie: cookieHeader } : {}),
            Referer: this.baseUrl,
            "X-Requested-With": "XMLHttpRequest",
          },
          body: new URLSearchParams({
            AntiforgeryFieldname: token,
            txtSearch: "",
            ddlExam: "0",
            ddlYear: "0",
            ddlDepartment: "0",
            Betch: "20",
            pageCount: "20",
            currentPage: "1",
            prop: "",
            asc: "true",
          }).toString(),
          signal: AbortSignal.timeout(10000),
        },
      );

      if (!postRes.ok) {
        return {
          sourceCode: "GSSSB",
          ok: false,
          items: [],
          error: `GSSSB API HTTP ${postRes.status}`,
        };
      }

      const data = (await postRes.json()) as {
        civilListOfOfficerMasterModels?: Array<{
          advertisementNo?: string;
          examName?: string;
          publishDate?: string;
          examtype?: string;
          categoryRemarks?: string;
        }>;
      };

      const rows = data.civilListOfOfficerMasterModels ?? [];
      const items: RawDiscoveredItem[] = rows
        .filter((r) => Boolean(r.advertisementNo || r.examName))
        .map((r) => {
          const title = normalizeGujaratiText(
            `${r.examName ?? ""} ${r.categoryRemarks ? `(${r.categoryRemarks})` : ""}`,
          );
          const kind = classifyItemKind(title);
          return {
            sourceCode: "GSSSB" as const,
            adNumber: r.advertisementNo ? r.advertisementNo.trim() : null,
            title: title.slice(0, 220),
            authorityCode: "GSSSB",
            listingUrl: this.baseUrl,
            pdfUrl: null,
            htmlDeadlineText: null,
            publishedAtIso: r.publishDate
              ? parseDdMmYyyyToIso(r.publishDate)
              : null,
            kind:
              kind !== "recruitment"
                ? kind
                : r.examtype?.toLowerCase().includes("direct recruitment")
                  ? ("recruitment" as const)
                  : kind,
            discoveredAtIso: new Date().toISOString(),
          };
        })
        .slice(0, 25);

      return { sourceCode: "GSSSB", ok: true, items };
    } catch (err) {
      return {
        sourceCode: "GSSSB",
        ok: false,
        items: [],
        error: err instanceof Error ? err.message : "GSSSB fetch failed",
      };
    }
  },
};

const gpssbAdapter: SourceAdapter = {
  code: "GPSSB",
  name: "Gujarat Panchayat Service Selection Board",
  priority: 1,
  baseUrl: "https://gpssb.gujarat.gov.in",
  async discover(): Promise<SourceDiscoveryResult> {
    const res = await fetchWithResilience(this.baseUrl, { timeoutMs: 10000 });
    if (!res.ok) {
      return {
        sourceCode: "GPSSB",
        ok: false,
        items: [],
        blockedByChallenge: res.blockedByChallenge,
        error: res.error,
      };
    }

    const $ = cheerio.load(res.text);
    const items: RawDiscoveredItem[] = [];
    const seen = new Set<string>();

    $("a[href*='EventActivity']").each((_, el) => {
      const title = normalizeGujaratiText($(el).text());
      const href = $(el).attr("href")?.trim();
      if (!href || isBoilerplateTitle(title)) return;
      const pdfUrl = new URL(href, this.baseUrl).toString();
      if (seen.has(pdfUrl)) return;
      seen.add(pdfUrl);

      const adMatch = title.match(AD_NO_REGEX);
      items.push({
        sourceCode: "GPSSB",
        adNumber: adMatch ? adMatch[1] : null,
        title: title.slice(0, 220),
        authorityCode: "GPSSB",
        listingUrl: this.baseUrl,
        pdfUrl: pdfUrl.toLowerCase().endsWith(".pdf") ? pdfUrl : null,
        htmlDeadlineText: null,
        kind: classifyItemKind(title),
        discoveredAtIso: new Date().toISOString(),
      });
    });

    return {
      sourceCode: "GPSSB",
      ok: true,
      items: items.slice(0, 25),
    };
  },
};

function createHtmlAdapter(config: {
  code: SourceCode;
  name: string;
  priority: 1 | 2;
  baseUrl: string;
  authorityCode: string;
}): SourceAdapter {
  return {
    code: config.code,
    name: config.name,
    priority: config.priority,
    baseUrl: config.baseUrl,
    async discover(): Promise<SourceDiscoveryResult> {
      const res = await fetchWithResilience(config.baseUrl, { timeoutMs: 8000 });
      if (!res.ok) {
        return {
          sourceCode: config.code,
          ok: false,
          items: [],
          blockedByChallenge: res.blockedByChallenge,
          error: res.error,
        };
      }
      const $ = cheerio.load(res.text);
      const items: RawDiscoveredItem[] = [];
      const seen = new Set<string>();

      $("a").each((_, el) => {
        const rawText = normalizeGujaratiText($(el).text());
        const href = $(el).attr("href")?.trim();
        if (!href || isBoilerplateTitle(rawText)) return;
        const lower = `${rawText} ${href}`.toLowerCase();
        if (
          !lower.includes("advt") &&
          !lower.includes("recruitment") &&
          !lower.includes("corrigendum") &&
          !lower.endsWith(".pdf")
        ) {
          return;
        }
        const absoluteUrl = new URL(href, config.baseUrl).toString();
        if (seen.has(absoluteUrl)) return;
        seen.add(absoluteUrl);
        const adMatch = rawText.match(AD_NO_REGEX);
        items.push({
          sourceCode: config.code,
          adNumber: adMatch ? adMatch[1] : null,
          title: rawText.slice(0, 220),
          authorityCode: config.authorityCode,
          listingUrl: config.baseUrl,
          pdfUrl: absoluteUrl.toLowerCase().endsWith(".pdf") ? absoluteUrl : null,
          htmlDeadlineText: null,
          kind: classifyItemKind(rawText),
          discoveredAtIso: new Date().toISOString(),
        });
      });

      return { sourceCode: config.code, ok: true, items: items.slice(0, 25) };
    },
  };
}

export const PRIORITY_1_ADAPTERS: SourceAdapter[] = [
  ojasAdapter,
  gpscAdapter,
  gpscOjasAdapter,
  gsssbAdapter,
  gpssbAdapter,
];

export const PRIORITY_2_ADAPTERS: SourceAdapter[] = [
  createHtmlAdapter({
    code: "GPRB",
    name: "Gujarat Police Recruitment Board",
    priority: 2,
    baseUrl: "https://lrdgujarat2021.in",
    authorityCode: "GPRB",
  }),
  createHtmlAdapter({
    code: "GHC",
    name: "High Court of Gujarat",
    priority: 2,
    baseUrl: "https://hc-ojas.gujarat.gov.in",
    authorityCode: "GHC",
  }),
  createHtmlAdapter({
    code: "SEB",
    name: "State Examination Board",
    priority: 2,
    baseUrl: "https://sebexam.org",
    authorityCode: "SEB",
  }),
  createHtmlAdapter({
    code: "GSRTC",
    name: "Gujarat State Road Transport Corporation",
    priority: 2,
    baseUrl: "https://gsrtc.in",
    authorityCode: "GSRTC",
  }),
  createHtmlAdapter({
    code: "MUNICIPAL",
    name: "Gujarat Municipal Corporations",
    priority: 2,
    baseUrl: "https://ahmedabadcity.gov.in",
    authorityCode: "MUNICIPAL",
  }),
];

export const ALL_SOURCE_ADAPTERS: SourceAdapter[] = [
  ...PRIORITY_1_ADAPTERS,
  ...PRIORITY_2_ADAPTERS,
];
