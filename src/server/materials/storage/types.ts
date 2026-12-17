export interface SignedPutResult {
  url: string;
  headers: Record<string, string>;
  expiresAtIso: string;
}

export interface SignedGetResult {
  url: string;
  expiresAtIso: string;
}

export interface StorageObjectHead {
  contentLength: number;
  contentType: string | null;
  etag: string;
  versionId?: string | null;
}

export interface StorageObjectVersion {
  key: string;
  versionId: string;
  isLatest: boolean;
  isDeleteMarker: boolean;
  size?: number;
}

export interface MaterialStorageAdapter {
  createSignedPut(params: {
    key: string;
    contentType: "application/pdf";
    contentLength: number;
    ttlSeconds: number;
  }): Promise<SignedPutResult>;

  createSignedGet(params: {
    key: string;
    downloadFilename: string;
    ttlSeconds: number;
    versionId?: string | null;
  }): Promise<SignedGetResult>;

  headObject(key: string): Promise<StorageObjectHead | null>;

  readBoundedBytes(
    key: string,
    maxBytes: number,
    expectedVersionId?: string | null
  ): Promise<Buffer>;

  copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string,
    expectedSourceVersionId?: string | null
  ): Promise<{ etag: string; versionId?: string | null }>;

  deleteObject(key: string): Promise<void>;

  verifyAbsent(key: string): Promise<boolean>;

  listObjectVersions(
    prefix: string,
    options?: { exactKey?: string; maxKeys?: number }
  ): Promise<StorageObjectVersion[]>;

  deleteObjectVersion(key: string, versionId: string): Promise<void>;

  deleteAllVersionsOfKey(key: string): Promise<{ deletedCount: number }>;

  verifyAllVersionsAbsent(key: string): Promise<boolean>;
}
