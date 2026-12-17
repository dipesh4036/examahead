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
  }): Promise<SignedGetResult>;

  headObject(key: string): Promise<StorageObjectHead | null>;

  readBoundedBytes(key: string, maxBytes: number): Promise<Buffer>;

  copyImmutable(
    sourceKey: string,
    destKey: string,
    expectedSourceEtag: string
  ): Promise<{ etag: string }>;

  deleteObject(key: string): Promise<void>;

  verifyAbsent(key: string): Promise<boolean>;
}
