import crypto from "node:crypto";

export interface PdfValidationResult {
  valid: boolean;
  reason?: string;
  sha256?: string;
  byteLength?: number;
}

const DISALLOWED_PDF_TOKENS = [
  "/Encrypt",
  "/JavaScript",
  "/JS",
  "/Launch",
  "/OpenAction",
];

export function validatePdfBuffer(
  bytes: Buffer,
  expectedBytes: number
): PdfValidationResult {
  if (bytes.byteLength !== expectedBytes) {
    return { valid: false, reason: "BYTE_LENGTH_MISMATCH" };
  }
  if (bytes.byteLength < 64) {
    return { valid: false, reason: "FILE_TOO_SMALL" };
  }
  const header = bytes.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") {
    return { valid: false, reason: "INVALID_PDF_SIGNATURE" };
  }

  const tail = bytes
    .subarray(Math.max(0, bytes.byteLength - 1024))
    .toString("latin1");
  if (!tail.includes("%%EOF")) {
    return { valid: false, reason: "TRUNCATED_PDF" };
  }

  const textSample = bytes.toString("latin1");
  for (const token of DISALLOWED_PDF_TOKENS) {
    if (textSample.includes(token)) {
      return { valid: false, reason: `DISALLOWED_PDF_FEATURE:${token}` };
    }
  }

  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  return { valid: true, sha256, byteLength: bytes.byteLength };
}
