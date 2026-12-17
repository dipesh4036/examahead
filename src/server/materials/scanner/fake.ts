import type {
  MaterialScannerAdapter,
  ScanResult,
} from "@/server/materials/scanner/types";

const EICAR_SIGNATURE =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

export class FakeMaterialScanner implements MaterialScannerAdapter {
  public forceResult: "CLEAN" | "INFECTED" | "SCAN_FAILED" | null = null;

  async scanBuffer(bytes: Buffer, expectedSha256: string): Promise<ScanResult> {
    if (this.forceResult === "SCAN_FAILED") {
      return {
        verdict: "SCAN_FAILED",
        engine: "fake-clamav",
        signatureVersion: "test-sig-1",
        scannedSha256: expectedSha256,
        reason: "FORCED_FAILURE",
      };
    }
    const text = bytes.toString("utf8");
    if (this.forceResult === "INFECTED" || text.includes(EICAR_SIGNATURE)) {
      return {
        verdict: "INFECTED",
        engine: "fake-clamav",
        signatureVersion: "test-sig-1",
        scannedSha256: expectedSha256,
        reason: "EICAR_TEST_SIGNATURE",
      };
    }
    return {
      verdict: "CLEAN",
      engine: "fake-clamav",
      signatureVersion: "test-sig-1",
      scannedSha256: expectedSha256,
    };
  }
}
