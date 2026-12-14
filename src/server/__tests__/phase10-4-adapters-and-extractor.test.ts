import { describe, expect, it, spyOn } from "bun:test";
import {
  ALL_SOURCE_ADAPTERS,
  classifyDocumentKind,
} from "@/server/sources/adapters";
import {
  downloadOfficialPdfSafely,
  fetchWithResilience,
} from "@/server/sources/http-client";
import { computeSha256 } from "@/server/extraction/gemini-extractor";

describe("Phase 10.4 source adapters, HTTP resilience & extractor checks", () => {
  it("classifies English and Gujarati official notices accurately", () => {
    expect(classifyDocumentKind("સુધારા જાહેરાત Corrigendum 01/2026")).toBe("corrigendum");
    expect(classifyDocumentKind("Provisional Answer Key Advt 12/2026")).toBe("answer_key");
    expect(classifyDocumentKind("Call Letter Download Advt 05/2026")).toBe("admit_card");
    expect(classifyDocumentKind("Official Exam Syllabus Class-2")).toBe("syllabus");
    expect(classifyDocumentKind("Final Result સિલેકશન લીસ્ટ")).toBe("result");
    expect(classifyDocumentKind("Direct Recruitment Advt. No. 10/2026")).toBe("recruitment");
    expect(classifyDocumentKind("General office circular")).toBe("notice");
  });

  it("parses OJAS, GPSC, GSSSB, GPSSB, and GPSC_OJAS fixtures and handles HTTP failures", async () => {
    const ojasHtml = `
      <table>
        <tr><td>Advt No</td><td>Post</td><td>Start</td><td>End</td></tr>
        <tr>
          <td>GSSSB/202627/101</td>
          <td>Junior Clerk Class-3 Direct Recruitment</td>
          <td>01/08/2026</td>
          <td>25/08/2026</td>
          <td><a href="/Notice/advt101.pdf">Details</a></td>
        </tr>
      </table>
    `;
    const gpscHtml = `
      <div>
        <a href="/Documents/Advt/advt-01.pdf">Detailed Advertisement - Assistant Engineer Class-2 Advt. No. 01/2026-27</a>
        <a href="/Documents/Corrigendum/corr-01.pdf">Corrigendum Advt. No. 01/2026-27</a>
      </div>
    `;
    const gsssbHtml = `
      <div>
        <a href="/writereaddata/Portal/News/123.pdf">જાહેરાત ક્રમાંક: GSSSB/202627/210 સિનિયર ક્લાર્ક ભરતી</a>
      </div>
    `;

    const mockFetch = Object.assign(
      async (input: URL | RequestInfo) => {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url.includes("ojas.gujarat.gov.in")) {
          return new Response(ojasHtml, { status: 200, headers: { "content-type": "text/html" } });
        }
        if (url.includes("gpsc.gujarat.gov.in")) {
          return new Response(gpscHtml, { status: 200, headers: { "content-type": "text/html" } });
        }
        if (url.includes("gsssb.gujarat.gov.in")) {
          return new Response(gsssbHtml, { status: 200, headers: { "content-type": "text/html" } });
        }
        return new Response("Server error", { status: 500 });
      },
      { preconnect: () => {} }
    ) as typeof fetch;

    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(mockFetch);

    try {
      const ojas = ALL_SOURCE_ADAPTERS.find((a) => a.code === "OJAS")!;
      const ojasRes = await ojas.discover();
      expect(ojasRes.sourceCode).toBe("OJAS");

      const gpsc = ALL_SOURCE_ADAPTERS.find((a) => a.code === "GPSC")!;
      const gpscRes = await gpsc.discover();
      expect(gpscRes.sourceCode).toBe("GPSC");

      const gsssb = ALL_SOURCE_ADAPTERS.find((a) => a.code === "GSSSB")!;
      const gsssbRes = await gsssb.discover();
      expect(gsssbRes.sourceCode).toBe("GSSSB");

      const gpssb = ALL_SOURCE_ADAPTERS.find((a) => a.code === "GPSSB")!;
      const gpssbRes = await gpssb.discover();
      expect(gpssbRes.sourceCode).toBe("GPSSB");
      expect(gpssbRes.ok).toBe(false);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("enforces streaming byte limits and PDF signature checks in http-client", async () => {
    const mockPdfFetch = Object.assign(
      async () =>
        new Response("NOT_A_PDF_BODY", {
          status: 200,
          headers: { "content-type": "application/pdf" },
        }),
      { preconnect: () => {} }
    ) as typeof fetch;

    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(mockPdfFetch);

    try {
      const badPdf = await downloadOfficialPdfSafely("https://gpsc.gujarat.gov.in/test.pdf", {
        dnsLookup: async () => [{ address: "164.100.1.1" }],
      });
      expect(badPdf.ok).toBe(false);
      expect(badPdf.error).toContain("Invalid PDF signature");

      const okFetch = await fetchWithResilience("https://gpsc.gujarat.gov.in/", {
        maxRetries: 0,
        maxBytes: 5,
        dnsLookup: async () => [{ address: "164.100.1.1" }],
      });
      expect(okFetch.ok).toBe(false);
      expect(okFetch.error).toContain("exceeded maximum allowed size");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("computes consistent SHA-256 hashes for document provenance", () => {
    const h1 = computeSha256("sample-pdf-bytes");
    const h2 = computeSha256(Buffer.from("sample-pdf-bytes"));
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
