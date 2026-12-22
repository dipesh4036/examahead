import { execFile } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { extractText } from "unpdf";

const execFileAsync = promisify(execFile);

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
  method: "pdf_text" | "pdf_ocr";
}

export interface OcrPageDiagnostic {
  pageNumber: number;
  method: "pdf_text" | "pdf_ocr" | "none";
  status: "ok" | "timeout" | "error" | "empty" | "ocr_unavailable";
  timeoutMs: number;
  errorReason: string | null;
}

export interface PdfTextExtractionResult {
  text: string;
  pages: ExtractedPdfPage[];
  pageCount: number;
  processedPages: number;
  truncatedPages: boolean;
  nextStartPage: number | null;
  method: "unpdf" | "ocr" | "mixed" | "none";
  isScannedOrEmpty: boolean;
  ocrAvailable: boolean;
  diagnostics: OcrPageDiagnostic[];
  failedPages: number[];
  topLevelError: string | null;
}

export interface ResumablePdfExtractionResult {
  text: string;
  pages: ExtractedPdfPage[];
  pageCount: number;
  processedPages: number;
  completed: boolean;
  nextStartPage: number | null;
  method: "unpdf" | "ocr" | "mixed" | "none";
  isScannedOrEmpty: boolean;
  ocrAvailable: boolean;
  diagnostics: OcrPageDiagnostic[];
  failedPages: number[];
  batchesExecuted: number;
  topLevelError: string | null;
}

/**
 * Sanitizes filesystem paths and host-specific details from error messages.
 */
export function sanitizeOcrErrorReason(err: unknown): string {
  const raw =
    err instanceof Error
      ? `${(err as NodeJS.ErrnoException).code ? `${(err as NodeJS.ErrnoException).code}: ` : ""}${err.message}`
      : String(err);

  return raw
    .replace(/\/[^\s:'"]+/g, "[path]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

/**
 * Detects corrupted legacy non-Unicode Gujarati PDF encodings (e.g. PUA/Cyrillic-like
 * substitution artifacts like ԟ, ӽ, ԃ alongside Gujarati or §ðĨ°).
 */
export function hasCorruptedLegacyGlyphs(text: string): boolean {
  if (!text || text.length < 20) return false;
  const suspicious = (text.match(/[\u0400-\u052F\u0250-\u02AF§ðĨ°¤–—]/g) ?? []).length;
  return suspicious >= 3 && suspicious / text.length > 0.015;
}

/**
 * Resolves native macOS Homebrew or standard POSIX binary paths reliably
 * even when non-interactive shells omit /opt/homebrew/bin from PATH.
 */
export async function resolveBinaryPath(name: "pdftoppm" | "pdftotext" | "tesseract"): Promise<string | null> {
  const envKey =
    name === "pdftoppm"
      ? process.env.PDFTOPPM_PATH
      : name === "pdftotext"
        ? process.env.PDFTOTEXT_PATH
        : process.env.TESSERACT_PATH;

  const candidates = [
    envKey?.trim(),
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
    `/usr/bin/${name}`,
  ].filter((c): c is string => Boolean(c));

  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Try next candidate
    }
  }

  try {
    const { stdout } = await execFileAsync("which", [name], { timeout: 3000 });
    const resolved = stdout.trim().split(/\r?\n/)[0];
    if (resolved) {
      await access(resolved, constants.X_OK);
      return resolved;
    }
  } catch {
    // Not in PATH
  }

  return null;
}

async function ocrSinglePage(
  pdftoppmBin: string,
  tesseractBin: string,
  pdfPath: string,
  tmpDir: string,
  pageNumber: number,
  timeoutMs: number
): Promise<{ text: string | null; diagnostic: OcrPageDiagnostic }> {
  try {
    const prefix = path.join(tmpDir, `page-${pageNumber}`);
    await execFileAsync(
      pdftoppmBin,
      ["-png", "-r", "200", "-f", String(pageNumber), "-l", String(pageNumber), pdfPath, prefix],
      { timeout: timeoutMs }
    );
    const files = (await readdir(tmpDir))
      .filter((f) => f.startsWith(`page-${pageNumber}`) && f.endsWith(".png"))
      .sort();
    if (files.length === 0) {
      return {
        text: null,
        diagnostic: {
          pageNumber,
          method: "pdf_ocr",
          status: "error",
          timeoutMs,
          errorReason: "pdftoppm produced no PNG output for page",
        },
      };
    }

    const { stdout } = await execFileAsync(
      tesseractBin,
      [path.join(tmpDir, files[0]), "stdout", "-l", "eng+guj"],
      { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 }
    );
    const trimmed = stdout.trim();
    if (trimmed.length < 20) {
      return {
        text: trimmed || null,
        diagnostic: {
          pageNumber,
          method: "pdf_ocr",
          status: "empty",
          timeoutMs,
          errorReason: `OCR output below threshold (${trimmed.length} chars)`,
        },
      };
    }

    return {
      text: trimmed,
      diagnostic: {
        pageNumber,
        method: "pdf_ocr",
        status: "ok",
        timeoutMs,
        errorReason: null,
      },
    };
  } catch (err) {
    const errObj = err as NodeJS.ErrnoException & { killed?: boolean; signal?: string };
    const isTimeout =
      Boolean(errObj.killed) ||
      errObj.code === "ETIMEDOUT" ||
      (errObj.message && /timed?\s*out/i.test(errObj.message));

    return {
      text: null,
      diagnostic: {
        pageNumber,
        method: "pdf_ocr",
        status: isTimeout ? "timeout" : "error",
        timeoutMs,
        errorReason: sanitizeOcrErrorReason(err),
      },
    };
  }
}

/**
 * Bounded page-by-page PDF text extractor with mixed text + OCR support
 * and explicit, non-silent per-page diagnostics.
 */
export async function extractTextFromPdfBytes(
  pdfBytes: Uint8Array | Buffer,
  options?: {
    startPage?: number;
    maxPages?: number;
    batchSize?: number;
    perPageTimeoutMs?: number;
  }
): Promise<PdfTextExtractionResult> {
  // Clone bytes so unpdf/pdf.js never detaches the caller's or OCR writer's buffer
  const bytes = Uint8Array.from(pdfBytes);
  const startPage = Math.max(1, options?.startPage ?? 1);
  const maxPages = Math.min(50, Math.max(1, options?.maxPages ?? 20));
  const batchSize = Math.min(10, Math.max(1, options?.batchSize ?? 5));
  const perPageTimeoutMs = options?.perPageTimeoutMs ?? 15_000;

  try {
    const res = await extractText(Uint8Array.from(bytes), { mergePages: false });
    const rawPages = Array.isArray(res.text) ? res.text : [res.text ?? ""];
    const totalPages = res.totalPages ?? rawPages.length;
    if (totalPages === 0 || startPage > totalPages) {
      return {
        text: "",
        pages: [],
        pageCount: totalPages,
        processedPages: 0,
        truncatedPages: false,
        nextStartPage: null,
        method: "none",
        isScannedOrEmpty: true,
        ocrAvailable: false,
        diagnostics: [],
        failedPages: [],
        topLevelError: totalPages === 0 ? "PDF contains zero pages" : null,
      };
    }

    const endPage = Math.min(totalPages, startPage + maxPages - 1);

    const [pdftoppmBin, tesseractBin] = await Promise.all([
      resolveBinaryPath("pdftoppm"),
      resolveBinaryPath("tesseract"),
    ]);
    const ocrAvailable = Boolean(pdftoppmBin && tesseractBin);

    const pagesNeedingOcr: number[] = [];
    const extractedPages: ExtractedPdfPage[] = [];
    const diagnostics: OcrPageDiagnostic[] = [];

    for (let p = startPage; p <= endPage; p++) {
      const raw = (rawPages[p - 1] ?? "").trim();
      if (raw.length >= 40 && !hasCorruptedLegacyGlyphs(raw)) {
        extractedPages.push({ pageNumber: p, text: raw, method: "pdf_text" });
        diagnostics.push({
          pageNumber: p,
          method: "pdf_text",
          status: "ok",
          timeoutMs: perPageTimeoutMs,
          errorReason: null,
        });
      } else {
        pagesNeedingOcr.push(p);
      }
    }

    if (pagesNeedingOcr.length > 0 && !ocrAvailable) {
      for (const pageNum of pagesNeedingOcr) {
        diagnostics.push({
          pageNumber: pageNum,
          method: "none",
          status: "ocr_unavailable",
          timeoutMs: perPageTimeoutMs,
          errorReason: `Missing native OCR binary (pdftoppm=${Boolean(pdftoppmBin)}, tesseract=${Boolean(tesseractBin)})`,
        });
      }
    } else if (ocrAvailable && pdftoppmBin && tesseractBin && pagesNeedingOcr.length > 0) {
      const tmpDir = await mkdtemp(path.join(os.tmpdir(), "examahead-ocr-"));
      try {
        const pdfPath = path.join(tmpDir, "doc.pdf");
        await writeFile(pdfPath, bytes);
        for (let i = 0; i < pagesNeedingOcr.length; i += batchSize) {
          const batch = pagesNeedingOcr.slice(i, i + batchSize);
          for (const pageNum of batch) {
            const { text, diagnostic } = await ocrSinglePage(
              pdftoppmBin,
              tesseractBin,
              pdfPath,
              tmpDir,
              pageNum,
              perPageTimeoutMs
            );
            diagnostics.push(diagnostic);
            if (text && text.length >= 20) {
              extractedPages.push({ pageNumber: pageNum, text, method: "pdf_ocr" });
            }
          }
        }
      } finally {
        await rm(tmpDir, { recursive: true, force: true });
      }
    }

    extractedPages.sort((a, b) => a.pageNumber - b.pageNumber);
    diagnostics.sort((a, b) => a.pageNumber - b.pageNumber);
    const failedPages = diagnostics
      .filter((d) => d.status !== "ok")
      .map((d) => d.pageNumber);

    const combined = extractedPages.map((p) => p.text).join("\n\n").trim();
    const hasText = extractedPages.some((p) => p.method === "pdf_text");
    const hasOcr = extractedPages.some((p) => p.method === "pdf_ocr");
    const method =
      hasText && hasOcr ? "mixed" : hasOcr ? "ocr" : hasText ? "unpdf" : "none";

    return {
      text: combined,
      pages: extractedPages,
      pageCount: totalPages,
      processedPages: endPage - startPage + 1,
      truncatedPages: endPage < totalPages,
      nextStartPage: endPage < totalPages ? endPage + 1 : null,
      method,
      isScannedOrEmpty: combined.length < 40,
      ocrAvailable,
      diagnostics,
      failedPages,
      topLevelError: null,
    };
  } catch (err) {
    return {
      text: "",
      pages: [],
      pageCount: 0,
      processedPages: 0,
      truncatedPages: false,
      nextStartPage: null,
      method: "none",
      isScannedOrEmpty: true,
      ocrAvailable: false,
      diagnostics: [],
      failedPages: [],
      topLevelError: sanitizeOcrErrorReason(err),
    };
  }
}

/**
 * Resumable multi-batch PDF/OCR processor that continues beyond 15 pages
 * using `nextStartPage` cursors up to a safe `maxTotalPages` bound.
 */
export async function extractAllPdfPagesResumable(
  pdfBytes: Uint8Array | Buffer,
  options?: {
    resumeFromPage?: number;
    batchPageLimit?: number;
    maxTotalPages?: number;
    ocrBatchSize?: number;
    perPageTimeoutMs?: number;
  }
): Promise<ResumablePdfExtractionResult> {
  const batchPageLimit = Math.min(25, Math.max(1, options?.batchPageLimit ?? 15));
  const maxTotalPages = Math.min(200, Math.max(batchPageLimit, options?.maxTotalPages ?? 120));
  const resumeFromPage = Math.max(1, options?.resumeFromPage ?? 1);

  const allPages: ExtractedPdfPage[] = [];
  const allDiagnostics: OcrPageDiagnostic[] = [];
  let cursor: number | null = resumeFromPage;
  let totalPageCount = 0;
  let totalProcessed = 0;
  let batchesExecuted = 0;
  let ocrAvailable = false;
  let topLevelError: string | null = null;

  while (cursor !== null && totalProcessed < maxTotalPages) {
    const remainingBudget = maxTotalPages - totalProcessed;
    const chunkMax = Math.min(batchPageLimit, remainingBudget);

    const chunk = await extractTextFromPdfBytes(Uint8Array.from(pdfBytes), {
      startPage: cursor,
      maxPages: chunkMax,
      batchSize: options?.ocrBatchSize ?? 5,
      perPageTimeoutMs: options?.perPageTimeoutMs ?? 15_000,
    });

    batchesExecuted += 1;
    totalPageCount = chunk.pageCount;
    totalProcessed += chunk.processedPages;
    ocrAvailable = ocrAvailable || chunk.ocrAvailable;
    if (chunk.topLevelError && !topLevelError) {
      topLevelError = chunk.topLevelError;
    }

    allPages.push(...chunk.pages);
    allDiagnostics.push(...chunk.diagnostics);

    if (!chunk.truncatedPages || chunk.nextStartPage === null || chunk.processedPages === 0) {
      cursor = null;
    } else {
      cursor = chunk.nextStartPage;
    }
  }

  allPages.sort((a, b) => a.pageNumber - b.pageNumber);
  allDiagnostics.sort((a, b) => a.pageNumber - b.pageNumber);
  const failedPages = allDiagnostics
    .filter((d) => d.status !== "ok")
    .map((d) => d.pageNumber);

  const combined = allPages.map((p) => p.text).join("\n\n").trim();
  const hasText = allPages.some((p) => p.method === "pdf_text");
  const hasOcr = allPages.some((p) => p.method === "pdf_ocr");
  const method =
    hasText && hasOcr ? "mixed" : hasOcr ? "ocr" : hasText ? "unpdf" : "none";

  return {
    text: combined,
    pages: allPages,
    pageCount: totalPageCount,
    processedPages: totalProcessed,
    completed: cursor === null,
    nextStartPage: cursor,
    method,
    isScannedOrEmpty: combined.length < 40,
    ocrAvailable,
    diagnostics: allDiagnostics,
    failedPages,
    batchesExecuted,
    topLevelError,
  };
}
