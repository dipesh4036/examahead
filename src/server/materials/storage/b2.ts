import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectVersionsCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type {
  MaterialStorageAdapter,
  SignedGetResult,
  SignedPutResult,
  StorageObjectHead,
  StorageObjectVersion,
} from "@/server/materials/storage/types";

export interface B2Config {
  keyId: string;
  applicationKey: string;
  bucketName: string;
  endpoint: string;
  region: string;
}

export function validateB2EndpointAndRegion(
  rawEndpoint: string,
  rawRegion: string
): { endpoint: string; region: string } {
  const region = rawRegion.trim();
  if (!region || !/^[a-z0-9-]+$/i.test(region)) {
    throw new Error("Invalid B2_REGION format");
  }
  let parsed: URL;
  try {
    parsed = new URL(rawEndpoint.trim());
  } catch {
    throw new Error("Invalid B2_ENDPOINT URL");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("B2_ENDPOINT must use HTTPS");
  }
  if (parsed.username || parsed.password) {
    throw new Error("B2_ENDPOINT must not embed credentials");
  }
  if (parsed.port) {
    throw new Error("B2_ENDPOINT must not specify a custom port");
  }
  if (parsed.search || parsed.hash || (parsed.pathname !== "/" && parsed.pathname !== "")) {
    throw new Error("B2_ENDPOINT must not contain path, query, or hash");
  }
  const host = parsed.hostname.toLowerCase();
  const expectedHost = `s3.${region.toLowerCase()}.backblazeb2.com`;
  if (host !== expectedHost) {
    throw new Error("B2_ENDPOINT hostname must match s3.<region>.backblazeb2.com");
  }
  return { endpoint: `https://${expectedHost}`, region };
}

export function getB2ConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): B2Config | null {
  const provider = env.MATERIALS_STORAGE_PROVIDER?.trim().toLowerCase();
  if (provider && provider !== "b2") {
    return null;
  }

  const keyId = env.B2_KEY_ID?.trim();
  const applicationKey = env.B2_APPLICATION_KEY?.trim();
  const bucketName = env.B2_BUCKET_NAME?.trim();
  const rawEndpoint = env.B2_ENDPOINT?.trim();
  const rawRegion = env.B2_REGION?.trim();

  if (!keyId || !applicationKey || !bucketName || !rawEndpoint || !rawRegion) {
    return null;
  }

  const { endpoint, region } = validateB2EndpointAndRegion(rawEndpoint, rawRegion);
  return { keyId, applicationKey, bucketName, endpoint, region };
}

function encodeS3CopySourcePath(bucket: string, key: string): string {
  const encodedKey = key
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${encodeURIComponent(bucket)}/${encodedKey}`;
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; $metadata?: { httpStatusCode?: number } };
  return (
    e.name === "NotFound" ||
    e.name === "NoSuchKey" ||
    e.$metadata?.httpStatusCode === 404
  );
}

export class BackblazeB2Storage implements MaterialStorageAdapter {
  private readonly client: S3Client;

  constructor(private readonly config: B2Config) {
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: {
        accessKeyId: config.keyId,
        secretAccessKey: config.applicationKey,
      },
      forcePathStyle: true,
    });
  }

  async createSignedPut(params: {
    key: string;
    contentType: "application/pdf";
    contentLength: number;
    ttlSeconds: number;
  }): Promise<SignedPutResult> {
    const cmd = new PutObjectCommand({
      Bucket: this.config.bucketName,
      Key: params.key,
      ContentType: params.contentType,
      ContentLength: params.contentLength,
    });
    const url = await getSignedUrl(this.client, cmd, {
      expiresIn: params.ttlSeconds,
    });
    return {
      url,
      headers: {
        "Content-Type": params.contentType,
        "Content-Length": String(params.contentLength),
      },
      expiresAtIso: new Date(Date.now() + params.ttlSeconds * 1000).toISOString(),
    };
  }

  async createSignedGet(params: {
    key: string;
    downloadFilename: string;
    ttlSeconds: number;
    versionId?: string | null;
  }): Promise<SignedGetResult> {
    const cmd = new GetObjectCommand({
      Bucket: this.config.bucketName,
      Key: params.key,
      ...(params.versionId ? { VersionId: params.versionId } : {}),
      ResponseContentDisposition: `attachment; filename="${params.downloadFilename}"`,
      ResponseContentType: "application/pdf",
      ResponseCacheControl: "private, no-store",
    });
    const url = await getSignedUrl(this.client, cmd, {
      expiresIn: params.ttlSeconds,
    });
    return {
      url,
      expiresAtIso: new Date(Date.now() + params.ttlSeconds * 1000).toISOString(),
    };
  }

  async headObject(key: string): Promise<StorageObjectHead | null> {
    try {
      const res = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
        { abortSignal: AbortSignal.timeout(10_000) }
      );
      return {
        contentLength: Number(res.ContentLength ?? 0),
        contentType: res.ContentType ?? null,
        etag: (res.ETag ?? "").replaceAll('"', ""),
        versionId: res.VersionId ?? null,
      };
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  async readBoundedBytes(
    key: string,
    maxBytes: number,
    expectedVersionId?: string | null
  ): Promise<Buffer> {
    const res = await this.client.send(
      new GetObjectCommand({
        Bucket: this.config.bucketName,
        Key: key,
        ...(expectedVersionId ? { VersionId: expectedVersionId } : {}),
      }),
      { abortSignal: AbortSignal.timeout(15_000) }
    );

    if (
      typeof res.ContentLength === "number" &&
      res.ContentLength > maxBytes
    ) {
      if (res.Body && "destroy" in res.Body && typeof res.Body.destroy === "function") {
        res.Body.destroy();
      }
      throw new Error("Object exceeds bounded read limit");
    }

    if (!res.Body) {
      throw new Error("Empty object body from B2");
    }

    const body = res.Body as {
      transformToWebStream?: () => ReadableStream<Uint8Array>;
      [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array>;
      destroy?: () => void;
    };

    const chunks: Buffer[] = [];
    let total = 0;

    if (typeof body.transformToWebStream === "function") {
      const reader = body.transformToWebStream().getReader();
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
          chunks.push(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
      }
      return Buffer.concat(chunks, total);
    }

    if (typeof body[Symbol.asyncIterator] === "function") {
      for await (const chunk of body as AsyncIterable<Uint8Array>) {
        const buf = Buffer.from(chunk);
        total += buf.byteLength;
        if (total > maxBytes) {
          body.destroy?.();
          throw new Error("Object exceeds bounded read limit");
        }
        chunks.push(buf);
      }
      return Buffer.concat(chunks, total);
    }

    throw new Error("Unsupported B2 response stream");
  }

  async copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string,
    expectedSourceVersionId?: string | null
  ): Promise<{ etag: string; versionId?: string | null }> {
    const existingDest = await this.headObject(destKey);
    if (existingDest) {
      throw new Error("Destination object already exists");
    }
    const baseSource = encodeS3CopySourcePath(this.config.bucketName, sourceKey);
    const copySource = expectedSourceVersionId
      ? `${baseSource}?versionId=${encodeURIComponent(expectedSourceVersionId)}`
      : baseSource;
    const res = await this.client.send(
      new CopyObjectCommand({
        Bucket: this.config.bucketName,
        Key: destKey,
        CopySource: copySource,
        CopySourceIfMatch: `"${expectedSourceEtag}"`,
        MetadataDirective: "REPLACE",
        ContentType: "application/pdf",
        CacheControl: "private, no-store",
      }),
      { abortSignal: AbortSignal.timeout(15_000) }
    );
    return {
      etag: (res.CopyObjectResult?.ETag ?? expectedSourceEtag).replaceAll('"', ""),
      versionId: res.VersionId ?? null,
    };
  }

  async deleteObject(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
        { abortSignal: AbortSignal.timeout(10_000) }
      );
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }
  }

  async verifyAbsent(key: string): Promise<boolean> {
    const head = await this.headObject(key);
    return head === null;
  }

  async listObjectVersions(
    prefix: string,
    options?: { exactKey?: string; maxKeys?: number }
  ): Promise<StorageObjectVersion[]> {
    const results: StorageObjectVersion[] = [];
    const maxKeys = options?.maxKeys ?? 1000;
    let keyMarker: string | undefined;
    let versionIdMarker: string | undefined;

    for (let page = 0; page < 20; page++) {
      const res = await this.client.send(
        new ListObjectVersionsCommand({
          Bucket: this.config.bucketName,
          Prefix: options?.exactKey ?? prefix,
          KeyMarker: keyMarker,
          VersionIdMarker: versionIdMarker,
          MaxKeys: Math.min(1000, maxKeys),
        }),
        { abortSignal: AbortSignal.timeout(10_000) }
      );

      for (const v of res.Versions ?? []) {
        if (!v.Key || !v.VersionId) continue;
        if (options?.exactKey && v.Key !== options.exactKey) continue;
        results.push({
          key: v.Key,
          versionId: v.VersionId,
          isLatest: Boolean(v.IsLatest),
          isDeleteMarker: false,
          size: typeof v.Size === "number" ? v.Size : undefined,
        });
      }

      for (const dm of res.DeleteMarkers ?? []) {
        if (!dm.Key || !dm.VersionId) continue;
        if (options?.exactKey && dm.Key !== options.exactKey) continue;
        results.push({
          key: dm.Key,
          versionId: dm.VersionId,
          isLatest: Boolean(dm.IsLatest),
          isDeleteMarker: true,
        });
      }

      if (!res.IsTruncated || !res.NextKeyMarker) {
        break;
      }
      if (results.length >= maxKeys || page === 19) {
        throw new Error("VERSION_LIST_INCOMPLETE");
      }
      keyMarker = res.NextKeyMarker;
      versionIdMarker = res.NextVersionIdMarker;
    }

    return results;
  }

  async deleteObjectVersion(key: string, versionId: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
          VersionId: versionId,
        }),
        { abortSignal: AbortSignal.timeout(10_000) }
      );
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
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
    const versions = await this.listObjectVersions(key, { exactKey: key });
    return versions.length === 0;
  }
}
