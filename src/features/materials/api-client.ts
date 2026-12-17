import type {
  AdminMaterialDto,
  MaterialCategoryDto,
  MaterialLanguageDto,
  OwnerMaterialDto,
  PublicMaterialDto,
} from "@/features/materials/types";
import type { MaterialReportReasonDto } from "@/features/materials/i18n";

export class MaterialsApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    const data = (await res.json()) as unknown;
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function expectOk<T>(res: Response): Promise<T> {
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const code = typeof data.error === "string" ? data.error : `HTTP_${res.status}`;
    const msg = typeof data.message === "string" ? data.message : code;
    throw new MaterialsApiClientError(res.status, code, msg);
  }
  return data as unknown as T;
}

export async function fetchPublicMaterials(params: {
  examId?: string;
  stageId?: string;
  category?: MaterialCategoryDto;
  language?: MaterialLanguageDto;
  q?: string;
  cursor?: string | null;
  limit?: number;
}): Promise<{ items: PublicMaterialDto[]; nextCursor: string | null }> {
  const sp = new URLSearchParams();
  if (params.examId) sp.set("examId", params.examId);
  if (params.stageId) sp.set("stageId", params.stageId);
  if (params.category) sp.set("category", params.category);
  if (params.language) sp.set("language", params.language);
  if (params.q?.trim()) sp.set("q", params.q.trim());
  if (params.cursor) sp.set("cursor", params.cursor);
  if (params.limit) sp.set("limit", String(params.limit));

  const res = await fetch(`/api/materials?${sp.toString()}`, {
    method: "GET",
    cache: "no-store",
  });
  return expectOk(res);
}

export async function fetchMyMaterials(params?: {
  cursor?: string | null;
  limit?: number;
}): Promise<{ items: OwnerMaterialDto[]; nextCursor?: string | null }> {
  const sp = new URLSearchParams();
  if (params?.cursor) sp.set("cursor", params.cursor);
  if (params?.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  const res = await fetch(`/api/materials/me${qs ? `?${qs}` : ""}`, {
    method: "GET",
    cache: "no-store",
  });
  return expectOk(res);
}

export interface InitiateUploadInput {
  examId: string;
  stageId: string | null;
  title: string;
  description: string | null;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  declaredBytes: number;
  mimeType: "application/pdf";
  permissionToShare: true;
  noPiiAttestation: true;
  idempotencyKey: string;
}

export interface InitiateUploadResponse {
  reservationId: string;
  materialId: string;
  upload: {
    url: string;
    headers: Record<string, string>;
    expiresAtIso: string;
  };
}

export async function initiateUploadReservation(
  input: InitiateUploadInput
): Promise<InitiateUploadResponse> {
  const res = await fetch("/api/materials/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return expectOk(res);
}

export function putFileToSignedUrl(params: {
  url: string;
  headers: Record<string, string>;
  file: File;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", params.url, true);
    xhr.timeout = 90_000;

    // Never set Content-Length manually in browser JS (forbidden header; browser supplies it from File)
    for (const [key, val] of Object.entries(params.headers)) {
      if (key.toLowerCase() === "content-length") continue;
      xhr.setRequestHeader(key, val);
    }

    const onAbort = () => {
      xhr.abort();
      reject(new MaterialsApiClientError(0, "UPLOAD_ABORTED", "Upload cancelled"));
    };
    if (params.signal) {
      if (params.signal.aborted) {
        onAbort();
        return;
      }
      params.signal.addEventListener("abort", onAbort, { once: true });
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0 && params.onProgress) {
        params.onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      params.signal?.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(
          new MaterialsApiClientError(
            xhr.status,
            "STORAGE_PUT_FAILED",
            `Direct storage upload failed (${xhr.status})`
          )
        );
      }
    };

    xhr.onerror = () => {
      params.signal?.removeEventListener("abort", onAbort);
      reject(
        new MaterialsApiClientError(
          0,
          "STORAGE_NETWORK_OR_CORS",
          "Direct storage upload failed due to network or CORS policy"
        )
      );
    };

    xhr.ontimeout = () => {
      params.signal?.removeEventListener("abort", onAbort);
      reject(
        new MaterialsApiClientError(408, "UPLOAD_TIMEOUT", "Direct upload timed out")
      );
    };

    xhr.send(params.file);
  });
}

export async function completeUploadReservation(
  reservationId: string
): Promise<{
  materialId: string;
  status: string;
  scanVerdict: string;
}> {
  const res = await fetch(
    `/api/materials/uploads/${encodeURIComponent(reservationId)}/complete`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }
  );
  return expectOk(res);
}

export async function requestMaterialDeletion(
  materialId: string
): Promise<{ id: string; status: string }> {
  const res = await fetch(`/api/materials/${encodeURIComponent(materialId)}`, {
    method: "DELETE",
  });
  return expectOk(res);
}

export async function requestMaterialDownload(
  materialId: string
): Promise<{ url: string; expiresAtIso: string }> {
  const res = await fetch(
    `/api/materials/${encodeURIComponent(materialId)}/download`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
  return expectOk(res);
}

export async function submitMaterialReport(
  materialId: string,
  payload: { reason: MaterialReportReasonDto; note?: string | null }
): Promise<{ reported: boolean }> {
  const res = await fetch(
    `/api/materials/${encodeURIComponent(materialId)}/report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return expectOk(res);
}

export async function fetchAdminMaterials(params: {
  status?: string;
  scanVerdict?: string;
  category?: string;
  examId?: string;
  cursor?: string | null;
  limit?: number;
}): Promise<{ items: AdminMaterialDto[]; nextCursor: string | null }> {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.scanVerdict) sp.set("scanVerdict", params.scanVerdict);
  if (params.category) sp.set("category", params.category);
  if (params.examId) sp.set("examId", params.examId);
  if (params.cursor) sp.set("cursor", params.cursor);
  if (params.limit) sp.set("limit", String(params.limit));

  const res = await fetch(`/api/admin/materials?${sp.toString()}`, {
    method: "GET",
    cache: "no-store",
  });
  return expectOk(res);
}

export async function moderateAdminMaterial(
  materialId: string,
  payload: { action: "APPROVE" | "REJECT" | "HIDE"; reasonCode?: string | null }
): Promise<{ id: string; status: string }> {
  const res = await fetch(
    `/api/admin/materials/${encodeURIComponent(materialId)}/moderate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return expectOk(res);
}
