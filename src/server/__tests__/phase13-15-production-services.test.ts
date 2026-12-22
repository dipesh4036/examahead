import { afterEach, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import net from "node:net";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { ClamAvScanner } from "@/server/materials/scanner/clamav";
import {
  getB2ConfigFromEnv,
  validateB2EndpointAndRegion,
} from "@/server/materials/storage/b2";

function sha256Hex(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function startLoopbackServer(
  onConnection: (socket: net.Socket) => void
): Promise<{ server: net.Server; port: number }> {
  return new Promise((resolve, reject) => {
    const server = net.createServer({ allowHalfOpen: true }, onConnection);
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("Failed to bind loopback server"));
        return;
      }
      resolve({ server, port: addr.port });
    });
  });
}

function closeServer(server: net.Server): Promise<void> {
  return new Promise((resolve) => {
    server.close(() => resolve());
  });
}

describe("Phase 13.15: Production Services", () => {
  const openServers: net.Server[] = [];

  afterEach(async () => {
    while (openServers.length > 0) {
      const srv = openServers.pop();
      if (srv) {
        await closeServer(srv);
      }
    }
  });

  describe("ClamAvScanner (loopback TCP)", () => {
    it("returns CLEAN when zVERSION and zINSTREAM return stream: OK", async () => {
      const seenCommands: string[] = [];
      const { server, port } = await startLoopbackServer((socket) => {
        const chunks: Buffer[] = [];
        let replied = false;
        socket.on("data", (chunk) => {
          chunks.push(chunk);
          if (replied) return;
          const raw = Buffer.concat(chunks);
          if (raw.subarray(0, 9).toString("utf8") === "zVERSION\0") {
            replied = true;
            seenCommands.push("VERSION");
            socket.end("ClamAV 1.3.1/27200\n");
            return;
          }
          if (
            raw.subarray(0, 10).toString("utf8") === "zINSTREAM\0" &&
            raw.length >= 14 &&
            raw.subarray(raw.length - 4).equals(Buffer.alloc(4, 0))
          ) {
            replied = true;
            seenCommands.push("INSTREAM");
            socket.end("stream: OK\n");
          }
        });
      });
      openServers.push(server);

      const scanner = new ClamAvScanner({
        host: "127.0.0.1",
        port,
        timeoutMs: 2_000,
      });
      const payload = Buffer.from("%PDF-1.4\n% clean sample\n%%EOF\n", "utf8");
      const digest = sha256Hex(payload);

      const result = await scanner.scanBuffer(payload, digest);

      expect(seenCommands).toEqual(["VERSION", "INSTREAM"]);
      expect(result).toEqual({
        verdict: "CLEAN",
        engine: "clamav",
        signatureVersion: "ClamAV 1.3.1/27200",
        scannedSha256: digest,
      });
    });

    it("returns INFECTED when zINSTREAM returns Eicar-Test-Signature FOUND", async () => {
      const { server, port } = await startLoopbackServer((socket) => {
        const chunks: Buffer[] = [];
        let replied = false;
        socket.on("data", (chunk) => {
          chunks.push(chunk);
          if (replied) return;
          const raw = Buffer.concat(chunks);
          if (raw.subarray(0, 9).toString("utf8") === "zVERSION\0") {
            replied = true;
            socket.end("ClamAV 1.3.1/27200\n");
            return;
          }
          if (
            raw.subarray(0, 10).toString("utf8") === "zINSTREAM\0" &&
            raw.length >= 14 &&
            raw.subarray(raw.length - 4).equals(Buffer.alloc(4, 0))
          ) {
            replied = true;
            socket.end("stream: Eicar-Test-Signature FOUND\n");
          }
        });
      });
      openServers.push(server);

      const scanner = new ClamAvScanner({
        host: "127.0.0.1",
        port,
        timeoutMs: 2_000,
      });
      const payload = Buffer.from(
        "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*",
        "utf8"
      );
      const digest = sha256Hex(payload);

      const result = await scanner.scanBuffer(payload, digest);

      expect(result.verdict).toBe("INFECTED");
      expect(result.engine).toBe("clamav");
      expect(result.signatureVersion).toBe("ClamAV 1.3.1/27200");
      expect(result.scannedSha256).toBe(digest);
      expect(result.reason).toBe("EICAR_OR_MALWARE_FOUND");
    });

    it("returns SCAN_FAILED with CLAMD_TIMEOUT on an unresponsive socket", async () => {
      const heldSockets: net.Socket[] = [];
      const { server, port } = await startLoopbackServer((socket) => {
        heldSockets.push(socket);
        // Intentionally never respond or end the socket.
      });
      openServers.push(server);

      try {
        const scanner = new ClamAvScanner({
          host: "127.0.0.1",
          port,
          timeoutMs: 80,
        });
        const payload = Buffer.from("timeout test", "utf8");
        const digest = sha256Hex(payload);

        const result = await scanner.scanBuffer(payload, digest);

        expect(result.verdict).toBe("SCAN_FAILED");
        expect(result.engine).toBe("clamav");
        expect(result.scannedSha256).toBe(digest);
        expect(result.reason).toBe("CLAMD_TIMEOUT");
      } finally {
        for (const s of heldSockets) {
          s.destroy();
        }
      }
    });

    it("returns SCAN_FAILED when connecting to a closed port (ECONNREFUSED)", async () => {
      const { server, port } = await startLoopbackServer(() => {});
      await closeServer(server);

      const scanner = new ClamAvScanner({
        host: "127.0.0.1",
        port,
        timeoutMs: 500,
      });
      const payload = Buffer.from("refused test", "utf8");
      const digest = sha256Hex(payload);

      const result = await scanner.scanBuffer(payload, digest);

      expect(result.verdict).toBe("SCAN_FAILED");
      expect(result.engine).toBe("clamav");
      expect(result.signatureVersion).toBe("unavailable");
      expect(result.scannedSha256).toBe(digest);
      expect(result.reason).toBeTruthy();
    });
  });

  describe("B2 endpoint & region validation", () => {
    it("accepts valid https://s3.eu-central-003.backblazeb2.com with eu-central-003", () => {
      expect(
        validateB2EndpointAndRegion(
          "https://s3.eu-central-003.backblazeb2.com",
          "eu-central-003"
        )
      ).toEqual({
        endpoint: "https://s3.eu-central-003.backblazeb2.com",
        region: "eu-central-003",
      });

      const cfg = getB2ConfigFromEnv({
        MATERIALS_STORAGE_PROVIDER: "b2",
        B2_KEY_ID: "key-id",
        B2_APPLICATION_KEY: "app-key",
        B2_BUCKET_NAME: "bucket-name",
        B2_ENDPOINT: "https://s3.eu-central-003.backblazeb2.com",
        B2_REGION: "eu-central-003",
      });
      expect(cfg).toEqual({
        keyId: "key-id",
        applicationKey: "app-key",
        bucketName: "bucket-name",
        endpoint: "https://s3.eu-central-003.backblazeb2.com",
        region: "eu-central-003",
      });
    });

    it("rejects non-Backblaze hosts, embedded credentials, custom ports, path/query, and region mismatches", () => {
      // Non-Backblaze host
      expect(() =>
        validateB2EndpointAndRegion("https://evil.example.com", "eu-central-003")
      ).toThrow();

      // Embedded credentials
      expect(() =>
        validateB2EndpointAndRegion(
          "https://user:pass@s3.eu-central-003.backblazeb2.com",
          "eu-central-003"
        )
      ).toThrow();

      // Custom port
      expect(() =>
        validateB2EndpointAndRegion(
          "https://s3.eu-central-003.backblazeb2.com:8443",
          "eu-central-003"
        )
      ).toThrow();

      // Path and query
      expect(() =>
        validateB2EndpointAndRegion(
          "https://s3.eu-central-003.backblazeb2.com/extra",
          "eu-central-003"
        )
      ).toThrow();
      expect(() =>
        validateB2EndpointAndRegion(
          "https://s3.eu-central-003.backblazeb2.com?foo=bar",
          "eu-central-003"
        )
      ).toThrow();

      // Region mismatch
      expect(() =>
        validateB2EndpointAndRegion(
          "https://s3.us-west-004.backblazeb2.com",
          "eu-central-003"
        )
      ).toThrow();

      // getB2ConfigFromEnv propagates validation errors
      expect(() =>
        getB2ConfigFromEnv({
          MATERIALS_STORAGE_PROVIDER: "b2",
          B2_KEY_ID: "key-id",
          B2_APPLICATION_KEY: "app-key",
          B2_BUCKET_NAME: "bucket-name",
          B2_ENDPOINT: "https://s3.us-west-004.backblazeb2.com",
          B2_REGION: "eu-central-003",
        })
      ).toThrow();
    });
  });

  describe("Auth.js & Web Push fail-closed contracts", () => {
    it("disables public registration, web push (even when WEB_PUSH_ENABLED=true without VAPID keys), and community uploads by default", () => {
      const emptyControls = getProductionFeatureControls({});
      expect(emptyControls.publicRegistrationEnabled).toBe(false);
      expect(emptyControls.webPushEnabled).toBe(false);
      expect(emptyControls.communityUploadsEnabled).toBe(false);

      const pushWithoutVapid = getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
      });
      expect(pushWithoutVapid.webPushEnabled).toBe(false);

      const pushMissingPrivateKey = getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
        VAPID_PUBLIC_KEY: "public-key-only",
      });
      expect(pushMissingPrivateKey.webPushEnabled).toBe(false);
    });
  });
});
