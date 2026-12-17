import crypto from "node:crypto";
import type {
  MaterialStorageAdapter,
  SignedGetResult,
  SignedPutResult,
  StorageObjectHead,
} from "@/server/materials/storage/types";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

export function getR2ConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): R2Config | null {
  const accountId = env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = env.R2_BUCKET_NAME?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

function sha256Hex(data: string | Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function signingKey(secret: string, dateStamp: string): Buffer {
  const kDate = hmacSha256(`AWS4${secret}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

function encodeS3Path(key: string): string {
  return key
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

export class CloudflareR2Storage implements MaterialStorageAdapter {
  private readonly host: string;

  constructor(private readonly config: R2Config) {
    this.host = `${config.accountId}.r2.cloudflarestorage.com`;
  }

  private signUrl(params: {
    method: "PUT" | "GET" | "HEAD" | "DELETE";
    key: string;
    ttlSeconds: number;
    query?: Record<string, string>;
    headers?: Record<string, string>;
  }): string {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
    const canonicalUri = `/${this.config.bucketName}/${encodeS3Path(params.key)}`;

    const signedHeaderEntries = Object.entries({
      host: this.host,
      ...(params.headers ?? {}),
    })
      .map(([k, v]) => [k.toLowerCase(), v.trim()] as const)
      .sort(([a], [b]) => a.localeCompare(b));

    const signedHeaders = signedHeaderEntries.map(([k]) => k).join(";");
    const canonicalHeaders = signedHeaderEntries
      .map(([k, v]) => `${k}:${v}\n`)
      .join("");

    const queryParams: Record<string, string> = {
      ...(params.query ?? {}),
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
      "X-Amz-Credential": `${this.config.accessKeyId}/${credentialScope}`,
      "X-Amz-Date": amzDate,
      "X-Amz-Expires": String(params.ttlSeconds),
      "X-Amz-SignedHeaders": signedHeaders,
    };

    const canonicalQuery = Object.keys(queryParams)
      .sort()
      .map(
        (k) =>
          `${encodeURIComponent(k)}=${encodeURIComponent(queryParams[k])}`
      )
      .join("&");

    const canonicalRequest = [
      params.method,
      canonicalUri,
      canonicalQuery,
      canonicalHeaders,
      signedHeaders,
      "UNSIGNED-PAYLOAD",
    ].join("\n");

    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const signature = crypto
      .createHmac("sha256", signingKey(this.config.secretAccessKey, dateStamp))
      .update(stringToSign)
      .digest("hex");

    return `https://${this.host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
  }

  async createSignedPut(params: {
    key: string;
    contentType: "application/pdf";
    contentLength: number;
    ttlSeconds: number;
  }): Promise<SignedPutResult> {
    const headers = {
      "Content-Type": params.contentType,
      "Content-Length": String(params.contentLength),
    };
    const url = this.signUrl({
      method: "PUT",
      key: params.key,
      ttlSeconds: params.ttlSeconds,
      headers,
    });
    return {
      url,
      headers,
      expiresAtIso: new Date(Date.now() + params.ttlSeconds * 1000).toISOString(),
    };
  }

  async createSignedGet(params: {
    key: string;
    downloadFilename: string;
    ttlSeconds: number;
  }): Promise<SignedGetResult> {
    const url = this.signUrl({
      method: "GET",
      key: params.key,
      ttlSeconds: params.ttlSeconds,
      query: {
        "response-content-disposition": `attachment; filename="${params.downloadFilename}"`,
        "response-content-type": "application/pdf",
      },
    });
    return {
      url,
      expiresAtIso: new Date(Date.now() + params.ttlSeconds * 1000).toISOString(),
    };
  }

  async headObject(key: string): Promise<StorageObjectHead | null> {
    const url = this.signUrl({ method: "HEAD", key, ttlSeconds: 60 });
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`R2 HEAD failed: ${res.status}`);
    return {
      contentLength: Number(res.headers.get("content-length") ?? "0"),
      contentType: res.headers.get("content-type"),
      etag: (res.headers.get("etag") ?? "").replaceAll('"', ""),
    };
  }

  async readBoundedBytes(key: string, maxBytes: number): Promise<Buffer> {
    const url = this.signUrl({ method: "GET", key, ttlSeconds: 60 });
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`R2 GET failed: ${res.status}`);

    const clHeader = res.headers.get("content-length");
    if (clHeader !== null) {
      const cl = Number(clHeader);
      if (Number.isFinite(cl) && cl > maxBytes) {
        await res.body?.cancel().catch(() => {});
        throw new Error("Object exceeds bounded read limit");
      }
    }

    if (!res.body) {
      const arr = await res.arrayBuffer();
      if (arr.byteLength > maxBytes) {
        throw new Error("Object exceeds bounded read limit");
      }
      return Buffer.from(arr);
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error("Object exceeds bounded read limit");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    return Buffer.concat(chunks, total);
  }

  async copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string
  ): Promise<{ etag: string }> {
    const copyHeaders = {
      "x-amz-copy-source": `/${this.config.bucketName}/${encodeS3Path(sourceKey)}`,
      "x-amz-copy-source-if-match": `"${expectedSourceEtag}"`,
      "if-none-match": "*",
    };
    const url = this.signUrl({
      method: "PUT",
      key: destKey,
      ttlSeconds: 60,
      headers: copyHeaders,
    });
    const res = await fetch(url, {
      method: "PUT",
      headers: copyHeaders,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`R2 copyImmutable failed: ${res.status}`);
    return { etag: (res.headers.get("etag") ?? expectedSourceEtag).replaceAll('"', "") };
  }

  async deleteObject(key: string): Promise<void> {
    const url = this.signUrl({ method: "DELETE", key, ttlSeconds: 60 });
    const res = await fetch(url, {
      method: "DELETE",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`R2 DELETE failed: ${res.status}`);
    }
  }

  async verifyAbsent(key: string): Promise<boolean> {
    const head = await this.headObject(key);
    return head === null;
  }
}
