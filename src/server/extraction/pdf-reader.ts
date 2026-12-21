import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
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

export interface PdfTextExtractionResult {
  text: string;
  pages: ExtractedPdfPage[];
  pageCount: number;
  processedPages: number;
  truncatedPages: boolean;
  method: "unpdf" | "ocr" | "mixed" | "none";
  isScannedOrEmpty: boolean;
  ocrAvailable: boolean;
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

async function hasBinary(name: string): Promise<boolean> {
  try {
    await execFileAsync("which", [name], { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

async function ocrSinglePage(
  pdfPath: string,
  tmpDir: string,
  pageNumber: number,
  timeoutMs: number
): Promise<string | null> {
  try {
    const prefix = path.join(tmpDir, `page-${pageNumber}`);
    await execFileAsync(
      "pdftoppm",
      ["-png", "-r", "200", "-f", String(pageNumber), "-l", String(pageNumber), pdfPath, prefix],
      { timeout: timeoutMs }
    );
    const files = (await readdir(tmpDir))
      .filter((f) => f.startsWith(`page-${pageNumber}`) && f.endsWith(".png"))
      .sort();
    if (files.length === 0) return null;
    const { stdout } = await execFileAsync(
      "tesseract",
      [path.join(tmpDir, files[0]), "stdout", "-l", "eng+guj"],
      { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 }
    );
    return stdout.trim();
  } catch {
    return null;
  }
}

/**
 * Bounded page-by-page PDF text extractor with mixed text + OCR support.
 * Handles scanned PDFs and legacy corrupted Gujarati font encodings via Poppler + Tesseract.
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
  const bytes = pdfBytes instanceof Uint8Array ? pdfBytes : new Uint8Array(pdfBytes);
  const startPage = Math.max(1, options?.startPage ?? 1);
  const maxPages = Math.min(50, Math.max(1, options?.maxPages ?? 20));
  const batchSize = Math.min(10, Math.max(1, options?.batchSize ?? 5));
  const perPageTimeoutMs = options?.perPageTimeoutMs ?? 15_000;

  try {
    const res = await extractText(bytes, { mergePages: false });
    const rawPages = Array.isArray(res.text) ? res.text : [res.text ?? ""];
    const totalPages = res.totalPages ?? rawPages.length;
    const endPage = Math.min(totalPages, startPage + maxPages - 1);

    const [hasPdftoppm, hasTesseract] = await Promise.all([
      hasBinary("pdftoppm"),
      hasBinary("tesseract"),
    ]);
    const ocrAvailable = hasPdftoppm && hasTesseract;

    const pagesNeedingOcr: number[] = [];
    const extractedPages: ExtractedPdfPage[] = [];

    for (let p = startPage; p <= endPage; p++) {
      const raw = (rawPages[p - 1] ?? "").trim();
      if (raw.length >= 40 && !hasCorruptedLegacyGlyphs(raw)) {
        extractedPages.push({ pageNumber: p, text: raw, method: "pdf_text" });
      } else {
        pagesNeedingOcr.push(p);
      }
    }

    if (ocrAvailable && pagesNeedingOcr.length > 0) {
      const tmpDir = await mkdtemp(path.join(os.tmpdir(), "examahead-ocr-"));
      try {
        const pdfPath = path.join(tmpDir, "doc.pdf");
        await writeFile(pdfPath, bytes);
        for (let i = 0; i < pagesNeedingOcr.length; i += batchSize) {
          const batch = pagesNeedingOcr.slice(i, i + batchSize);
          for (const pageNum of batch) {
            const ocrText = await ocrSinglePage(pdfPath, tmpDir, pageNum, perPageTimeoutMs);
            if (ocrText && ocrText.length >= 20) {
              extractedPages.push({ pageNumber: pageNum, text: ocrText, method: "pdf_ocr" });
            }
          }
        }
      } finally {
        await rm(tmpDir, { recursive: true, force: true });
      }
    }

    extractedPages.sort((a, b) => a.pageNumber - b.pageNumber);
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
      method,
      isScannedOrEmpty: combined.length < 40,
      ocrAvailable,
    };
  } catch {
    return {
      text: "",
      pages: [],
      pageCount: 0,
      processedPages: 0,
      truncatedPages: false,
      method: "none",
      isScannedOrEmpty: true,
      ocrAvailable: false,
    };
  }
}
