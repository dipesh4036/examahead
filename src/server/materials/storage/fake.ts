import crypto from "node:crypto";
import type {
  MaterialStorageAdapter,
  SignedGetResult,
  SignedPutResult,
  StorageObjectHead,
} from "@/server/materials/storage/types";

interface StoredObject {
  bytes: Buffer;
  contentType: string;
  etag: string;
}

export class FakeMaterialStorage implements MaterialStorageAdapter {
  private readonly objects = new Map<string, StoredObject>();
  public injectFailure: { op: string; error: Error } | null = null;

  private maybeFail(op: string): void {
    if (this.injectFailure && this.injectFailure.op === op) {
      throw this.injectFailure.error;
    }
  }

  async putObject(
    key: string,
    bytes: Buffer,
    contentType = "application/pdf"
  ): Promise<{ etag: string }> {
    this.maybeFail("putObject");
    const etag = crypto.createHash("md5").update(bytes).digest("hex");
    this.objects.set(key, { bytes: Buffer.from(bytes), contentType, etag });
    return { etag };
  }

  async createSignedPut(params: {
    key: string;
    contentType: "application/pdf";
    contentLength: number;
    ttlSeconds: number;
  }): Promise<SignedPutResult> {
    this.maybeFail("createSignedPut");
    const expiresAtIso = new Date(
      Date.now() + params.ttlSeconds * 1000
    ).toISOString();
    return {
      url: `https://fake-r2.local/put/${encodeURIComponent(params.key)}`,
      headers: {
        "Content-Type": params.contentType,
        "Content-Length": String(params.contentLength),
      },
      expiresAtIso,
    };
  }

  async createSignedGet(params: {
    key: string;
    downloadFilename: string;
    ttlSeconds: number;
  }): Promise<SignedGetResult> {
    this.maybeFail("createSignedGet");
    const expiresAtIso = new Date(
      Date.now() + params.ttlSeconds * 1000
    ).toISOString();
    return {
      url: `https://fake-r2.local/get/${encodeURIComponent(params.key)}?filename=${encodeURIComponent(params.downloadFilename)}`,
      expiresAtIso,
    };
  }

  async headObject(key: string): Promise<StorageObjectHead | null> {
    this.maybeFail("headObject");
    const obj = this.objects.get(key);
    if (!obj) return null;
    return {
      contentLength: obj.bytes.byteLength,
      contentType: obj.contentType,
      etag: obj.etag,
    };
  }

  async readBoundedBytes(key: string, maxBytes: number): Promise<Buffer> {
    this.maybeFail("readBoundedBytes");
    const obj = this.objects.get(key);
    if (!obj) throw new Error("Object not found");
    if (obj.bytes.byteLength > maxBytes) {
      throw new Error("Object exceeds bounded read limit");
    }
    return Buffer.from(obj.bytes);
  }

  async copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string
  ): Promise<{ etag: string }> {
    this.maybeFail("copyImmutable");
    if (this.objects.has(destKey)) {
      throw new Error("Destination object already exists");
    }
    const src = this.objects.get(sourceKey);
    if (!src) throw new Error("Source object not found");
    if (src.etag !== expectedSourceEtag) {
      throw new Error("Source ETag mismatch");
    }
    this.objects.set(destKey, {
      bytes: Buffer.from(src.bytes),
      contentType: src.contentType,
      etag: src.etag,
    });
    return { etag: src.etag };
  }

  async deleteObject(key: string): Promise<void> {
    this.maybeFail("deleteObject");
    this.objects.delete(key);
  }

  async verifyAbsent(key: string): Promise<boolean> {
    this.maybeFail("verifyAbsent");
    return !this.objects.has(key);
  }
}
