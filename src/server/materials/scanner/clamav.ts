import net from "node:net";
import type {
  MaterialScannerAdapter,
  ScanResult,
} from "@/server/materials/scanner/types";

export interface ClamAvConfig {
  host: string;
  port: number;
  timeoutMs: number;
}

export function getClamAvConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): ClamAvConfig | null {
  const host = env.CLAMD_HOST?.trim();
  if (!host) return null;
  const rawPort = Number(env.CLAMD_PORT ?? "3310");
  const port = Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 3310;
  return { host, port, timeoutMs: 15_000 };
}

function sendClamdInstream(
  cfg: ClamAvConfig,
  command: string,
  payload?: Buffer
): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({
      host: cfg.host,
      port: cfg.port,
      allowHalfOpen: true,
    });
    let response = "";
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      socket.destroy();
      if (err) reject(err);
      else resolve(response.replace(/\0+$/, "").trim());
    };

    timer = setTimeout(() => {
      finish(new Error("CLAMD_TIMEOUT"));
    }, cfg.timeoutMs);
    socket.setTimeout(cfg.timeoutMs, () => {
      finish(new Error("CLAMD_TIMEOUT"));
    });
    socket.on("error", (err) => finish(err));
    socket.on("data", (chunk) => {
      response += chunk.toString("utf8");
      if (response.includes("\0") || response.includes("\n")) {
        finish();
      }
    });
    socket.on("end", () => finish());
    socket.on("close", () => finish());

    socket.on("connect", () => {
      socket.write(`z${command}\0`);
      if (payload) {
        const chunkSize = 64 * 1024;
        for (let offset = 0; offset < payload.length; offset += chunkSize) {
          const slice = payload.subarray(offset, offset + chunkSize);
          const lenBuf = Buffer.allocUnsafe(4);
          lenBuf.writeUInt32BE(slice.length, 0);
          socket.write(lenBuf);
          socket.write(slice);
        }
        const zeroBuf = Buffer.alloc(4, 0);
        socket.write(zeroBuf);
      }
    });
  });
}

export class ClamAvScanner implements MaterialScannerAdapter {
  constructor(private readonly config: ClamAvConfig) {}

  async scanBuffer(bytes: Buffer, expectedSha256: string): Promise<ScanResult> {
    try {
      const versionStr = await sendClamdInstream(this.config, "VERSION").catch(
        () => "clamd-unknown"
      );
      const reply = await sendClamdInstream(this.config, "INSTREAM", bytes);
      if (reply.endsWith("OK") && !reply.includes("FOUND")) {
        return {
          verdict: "CLEAN",
          engine: "clamav",
          signatureVersion: versionStr,
          scannedSha256: expectedSha256,
        };
      }
      if (reply.includes("FOUND")) {
        return {
          verdict: "INFECTED",
          engine: "clamav",
          signatureVersion: versionStr,
          scannedSha256: expectedSha256,
          reason: "EICAR_OR_MALWARE_FOUND",
        };
      }
      return {
        verdict: "SCAN_FAILED",
        engine: "clamav",
        signatureVersion: versionStr,
        scannedSha256: expectedSha256,
        reason: "UNEXPECTED_CLAMD_REPLY",
      };
    } catch (err) {
      return {
        verdict: "SCAN_FAILED",
        engine: "clamav",
        signatureVersion: "unavailable",
        scannedSha256: expectedSha256,
        reason: err instanceof Error ? err.message : "CLAMD_ERROR",
      };
    }
  }
}
