import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { extractText } from "unpdf";

const execFileAsync = promisify(execFile);

export interface PdfTextExtractionResult {
  text: string;
  pageCount: number;
  method: "unpdf" | "ocr" | "none";
  isScannedOrEmpty: boolean;
  ocrAvailable: boolean;
}

async function hasBinary(name: string): Promise<boolean> {
  try {
    await execFileAsync("which", [name]);
    return true;
  } catch {
    return false;
  }
}

async function tryOcrPdf(pdfBytes: Uint8Array): Promise<string | null> {
  const [hasPdftoppm, hasTesseract] = await Promise.all([
    hasBinary("pdftoppm"),
    hasBinary("tesseract"),
  ]);
  if (!hasPdftoppm || !hasTesseract) return null;

  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "examahead-ocr-"));
  try {
    const pdfPath = path.join(tmpDir, "doc.pdf");
    await writeFile(pdfPath, pdfBytes);
    await execFileAsync("pdftoppm", ["-png", "-f", "1", "-l", "3", pdfPath, path.join(tmpDir, "page")]);
    const { readdir } = await import("node:fs/promises");
    const files = (await readdir(tmpDir)).filter((f) => f.endsWith(".png")).sort();
    const chunks: string[] = [];
    for (const file of files) {
      const { stdout } = await execFileAsync("tesseract", [
        path.join(tmpDir, file),
        "stdout",
        "-l",
        "eng+guj",
      ]);
      chunks.push(stdout);
    }
    return chunks.join("\n").trim();
  } catch {
    return null;
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Extracts text from real PDF bytes using `unpdf` first,
 * falling back to local OCR (pdftoppm + tesseract) when scanned and tools exist.
 */
export async function extractTextFromPdfBytes(
  pdfBytes: Uint8Array | Buffer
): Promise<PdfTextExtractionResult> {
  const bytes = pdfBytes instanceof Uint8Array ? pdfBytes : new Uint8Array(pdfBytes);
  try {
    const res = await extractText(bytes, { mergePages: true });
    const text = (Array.isArray(res.text) ? res.text.join("\n") : res.text ?? "").trim();
    if (text.length >= 40) {
      return {
        text,
        pageCount: res.totalPages ?? 1,
        method: "unpdf",
        isScannedOrEmpty: false,
        ocrAvailable: false,
      };
    }

    const ocrText = await tryOcrPdf(bytes);
    if (ocrText && ocrText.length >= 40) {
      return {
        text: ocrText,
        pageCount: res.totalPages ?? 1,
        method: "ocr",
        isScannedOrEmpty: false,
        ocrAvailable: true,
      };
    }

    return {
      text,
      pageCount: res.totalPages ?? 1,
      method: "none",
      isScannedOrEmpty: true,
      ocrAvailable: ocrText !== null,
    };
  } catch {
    return {
      text: "",
      pageCount: 0,
      method: "none",
      isScannedOrEmpty: true,
      ocrAvailable: false,
    };
  }
}
