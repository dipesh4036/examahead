import crypto from "node:crypto";
import type {
  MaterialStorageAdapter,
  SignedGetResult,
  SignedPutResult,
  StorageObjectHead,
  StorageObjectVersion,
} from "@/server/materials/storage/types";

interface StoredVersion {
  versionId: string;
  bytes: Buffer;
  contentType: string;
  etag: string;
  isDeleteMarker: boolean;
}

export class FakeMaterialStorage implements MaterialStorageAdapter {
  private readonly versions = new Map<string, StoredVersion[]>();
  public injectFailure: { op: string; error: Error } | null = null;

  private maybeFail(op: string): void {
    if (this.injectFailure && this.injectFailure.op === op) {
      throw this.injectFailure.error;
    }
  }

  private getLatest(key: string): StoredVersion | null {
    const list = this.versions.get(key);
    if (!list || list.length === 0) return null;
    return list[list.length - 1];
  }

  async putObject(
    key: string,
    bytes: Buffer,
    contentType = "application/pdf"
  ): Promise<{ etag: string; versionId: string }> {
    this.maybeFail("putObject");
    const etag = crypto.createHash("md5").update(bytes).digest("hex");
    const versionId = `v_${crypto.randomUUID().slice(0, 12)}`;
    const list = this.versions.get(key) ?? [];
    list.push({
      versionId,
      bytes: Buffer.from(bytes),
      contentType,
      etag,
      isDeleteMarker: false,
    });
    this.versions.set(key, list);
    return { etag, versionId };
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
      url: `https://fake-b2.local/put/${encodeURIComponent(params.key)}`,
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
    versionId?: string | null;
  }): Promise<SignedGetResult> {
    this.maybeFail("createSignedGet");
    const expiresAtIso = new Date(
      Date.now() + params.ttlSeconds * 1000
    ).toISOString();
    const versionSuffix = params.versionId
      ? `&versionId=${encodeURIComponent(params.versionId)}`
      : "";
    return {
      url: `https://fake-b2.local/get/${encodeURIComponent(params.key)}?filename=${encodeURIComponent(params.downloadFilename)}${versionSuffix}`,
      expiresAtIso,
    };
  }

  async headObject(key: string): Promise<StorageObjectHead | null> {
    this.maybeFail("headObject");
    const latest = this.getLatest(key);
    if (!latest || latest.isDeleteMarker) return null;
    return {
      contentLength: latest.bytes.byteLength,
      contentType: latest.contentType,
      etag: latest.etag,
      versionId: latest.versionId,
    };
  }

  async readBoundedBytes(
    key: string,
    maxBytes: number,
    expectedVersionId?: string | null
  ): Promise<Buffer> {
    this.maybeFail("readBoundedBytes");
    const list = this.versions.get(key) ?? [];
    const target = expectedVersionId
      ? list.find((v) => v.versionId === expectedVersionId)
      : this.getLatest(key);
    if (!target || target.isDeleteMarker) {
      throw new Error("Object not found");
    }
    if (target.bytes.byteLength > maxBytes) {
      throw new Error("Object exceeds bounded read limit");
    }
    return Buffer.from(target.bytes);
  }

  async copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string,
    expectedSourceVersionId?: string | null
  ): Promise<{ etag: string; versionId: string }> {
    this.maybeFail("copyImmutable");
    const existingDest = this.getLatest(destKey);
    if (existingDest && !existingDest.isDeleteMarker) {
      throw new Error("Destination object already exists");
    }
    const srcList = this.versions.get(sourceKey) ?? [];
    const src = expectedSourceVersionId
      ? srcList.find((v) => v.versionId === expectedSourceVersionId)
      : this.getLatest(sourceKey);
    if (!src || src.isDeleteMarker) {
      throw new Error("Source object not found");
    }
    if (src.etag !== expectedSourceEtag) {
      throw new Error("Source ETag mismatch");
    }
    const versionId = `v_${crypto.randomUUID().slice(0, 12)}`;
    const list = this.versions.get(destKey) ?? [];
    list.push({
      versionId,
      bytes: Buffer.from(src.bytes),
      contentType: src.contentType,
      etag: src.etag,
      isDeleteMarker: false,
    });
    this.versions.set(destKey, list);
    return { etag: src.etag, versionId };
  }

  /**
   * Simulates S3/B2 unversioned delete: appends a delete marker while preserving prior versions!
   */
  async deleteObject(key: string): Promise<void> {
    this.maybeFail("deleteObject");
    const list = this.versions.get(key);
    if (!list || list.length === 0) return;
    list.push({
      versionId: `dm_${crypto.randomUUID().slice(0, 12)}`,
      bytes: Buffer.alloc(0),
      contentType: "",
      etag: "",
      isDeleteMarker: true,
    });
  }

  async verifyAbsent(key: string): Promise<boolean> {
    this.maybeFail("verifyAbsent");
    const latest = this.getLatest(key);
    return !latest || latest.isDeleteMarker;
  }

  async listObjectVersions(
    prefix: string,
    options?: { exactKey?: string }
  ): Promise<StorageObjectVersion[]> {
    this.maybeFail("listObjectVersions");
    const out: StorageObjectVersion[] = [];
    for (const [key, list] of this.versions.entries()) {
      if (options?.exactKey ? key !== options.exactKey : !key.startsWith(prefix)) {
        continue;
      }
      list.forEach((v, idx) => {
        out.push({
          key,
          versionId: v.versionId,
          isLatest: idx === list.length - 1,
          isDeleteMarker: v.isDeleteMarker,
          size: v.isDeleteMarker ? undefined : v.bytes.byteLength,
        });
      });
    }
    return out;
  }

  async deleteObjectVersion(key: string, versionId: string): Promise<void> {
    this.maybeFail("deleteObjectVersion");
    const list = this.versions.get(key);
    if (!list) return;
    const filtered = list.filter((v) => v.versionId !== versionId);
    if (filtered.length === 0) {
      this.versions.delete(key);
    } else {
      this.versions.set(key, filtered);
    }
  }

  async deleteAllVersionsOfKey(key: string): Promise<{ deletedCount: number }> {
    const versions = await this.listObjectVersions(key, { exactKey: key });
    let deletedCount = 0;
    for (const v of versions) {
      await this.deleteObjectVersion(v.key, v.versionId);
      deletedCount++;
    }
    return { deletedCount };
  }

  async verifyAllVersionsAbsent(key: string): Promise<boolean> {
    this.maybeFail("verifyAllVersionsAbsent");
    const versions = await this.listObjectVersions(key, { exactKey: key });
    return versions.length === 0;
  }
}
