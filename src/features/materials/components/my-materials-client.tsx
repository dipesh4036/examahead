"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  Languages,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  fetchMyMaterials,
  MaterialsApiClientError,
  requestMaterialDeletion,
} from "@/features/materials/api-client";
import {
  CATEGORY_LABELS,
  formatIstDateTime,
  formatMaterialBytes,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  MODERATION_REASON_LABELS,
  SCAN_VERDICT_LABELS,
  STATUS_LABELS,
} from "@/features/materials/i18n";
import type {
  MaterialScanVerdictDto,
  MaterialStatusDto,
  OwnerMaterialDto,
} from "@/features/materials/types";

interface MaterialsFlagsProp {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
}

interface MyMaterialsClientProps {
  flags: MaterialsFlagsProp;
}

function getStatusBadgeVariant(status: MaterialStatusDto) {
  switch (status) {
    case "APPROVED":
      return "success-light" as const;
    case "PENDING_REVIEW":
    case "RESERVED":
      return "info-light" as const;
    case "QUARANTINED":
      return "warning-light" as const;
    case "REJECTED":
    case "HIDDEN":
    case "DELETE_PENDING":
    case "PURGED":
      return "destructive-light" as const;
    case "EXPIRED":
    default:
      return "outline" as const;
  }
}

function getScanBadgeVariant(verdict: MaterialScanVerdictDto) {
  switch (verdict) {
    case "CLEAN":
      return "success-light" as const;
    case "NOT_SCANNED":
      return "info-light" as const;
    case "INFECTED":
    case "SCAN_FAILED":
    default:
      return "destructive-light" as const;
  }
}

export function MyMaterialsClient({ flags }: MyMaterialsClientProps) {
  const [locale, setLocale] = React.useState<"en" | "gu">("en");
  const gu = locale === "gu";

  const [items, setItems] = React.useState<OwnerMaterialDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  );
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const loadInitial = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const res = await fetchMyMaterials({ limit: 50 });
      setItems(res.items);
      setNextCursor(res.nextCursor ?? null);
    } catch (err) {
      if (err instanceof MaterialsApiClientError) {
        setError(mapMaterialApiError(err.code, locale));
      } else {
        setError(mapMaterialApiError(undefined, locale));
      }
    } finally {
      setLoading(false);
    }
  }, [locale]);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      await Promise.resolve();
      if (!cancelled) {
        await loadInitial();
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [loadInitial]);

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setActionError(null);
    try {
      const res = await fetchMyMaterials({ cursor: nextCursor, limit: 50 });
      setItems((prev) => [...prev, ...res.items]);
      setNextCursor(res.nextCursor ?? null);
    } catch (err) {
      if (err instanceof MaterialsApiClientError) {
        setActionError(mapMaterialApiError(err.code, locale));
      } else {
        setActionError(mapMaterialApiError(undefined, locale));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleConfirmDelete(materialId: string) {
    setDeletingId(materialId);
    setActionError(null);
    try {
      const result = await requestMaterialDeletion(materialId);
      setItems((prev) =>
        prev.map((item) =>
          item.id === materialId
            ? { ...item, status: result.status as MaterialStatusDto }
            : item
        )
      );
      setConfirmDeleteId(null);
    } catch (err) {
      if (err instanceof MaterialsApiClientError) {
        setActionError(mapMaterialApiError(err.code, locale));
      } else {
        setActionError(mapMaterialApiError(undefined, locale));
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-4 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/preparation/materials"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span>{gu ? "સામગ્રી" : "Materials"}</span>
            </Link>
          </div>
          <h1 className="type-page-heading break-words text-foreground">
            {gu ? "મારા અપલોડ્સ" : "My Uploads"}
          </h1>
          <p className="type-meta break-words text-muted-foreground">
            {gu
              ? "તમે અપલોડ કરેલી અભ્યાસ સામગ્રીની મંજૂરી સ્થિતિ, સ્કેન પરિણામ અને સમાપ્તિ તારીખ જુઓ."
              : "Track moderation status, security scan verdicts, and expiry dates for your uploaded PDFs."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale((prev) => (prev === "en" ? "gu" : "en"))}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-hover"
            aria-label={gu ? "Switch language to English" : "ભાષા ગુજરાતીમાં બદલો"}
          >
            <Languages className="size-4 text-primary" />
            <span>{gu ? "English" : "ગુજરાતી"}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadInitial()}
            disabled={loading}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="size-4 text-primary" />
            <span>{gu ? "રિફ્રેશ" : "Refresh"}</span>
          </button>

          {flags.uploadsEnabled && (
            <Link
              href="/preparation/materials/upload"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <Upload className="size-4 shrink-0" />
              <span>{gu ? "નવું અપલોડ" : "Share Material"}</span>
            </Link>
          )}
        </div>
      </div>

      {!flags.enabled && (
        <Alert variant="warning" className="mb-6">
          <AlertTriangle className="size-4" />
          <AlertTitle>
            {gu ? "અભ્યાસ સામગ્રી સુવિધા બંધ છે" : "Study Materials Disabled"}
          </AlertTitle>
          <AlertDescription>
            {gu
              ? "આ સુવિધા હાલમાં જાળવણી અથવા નીતિને કારણે બંધ છે."
              : "Study materials feature is currently disabled."}
          </AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="size-4" />
          <AlertTitle>{gu ? "ક્રિયા નિષ્ફળ" : "Action Failed"}</AlertTitle>
          <AlertDescription className="break-words">
            {actionError}
          </AlertDescription>
        </Alert>
      )}

      <Frame spacing="default">
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FrameTitle>
              {gu ? "અપલોડ કરેલા દસ્તાવેજો" : "Uploaded Documents"}
            </FrameTitle>
            {!loading && !error && (
              <Badge variant="secondary" className="tabular-nums">
                {items.length} {gu ? "ફાઇલો" : items.length === 1 ? "file" : "files"}
              </Badge>
            )}
          </div>
          <FrameDescription className="break-words">
            {gu
              ? "મંજૂર થયેલ સામગ્રી સંબંધિત પરીક્ષા પૂર્ણ ન થાય ત્યાં સુધી ઉપલબ્ધ રહે છે."
              : "Approved materials remain available until the linked exam stage completes."}
          </FrameDescription>
        </FrameHeader>

        {loading ? (
          <FramePanel className="space-y-4">
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
          </FramePanel>
        ) : error ? (
          <FramePanel>
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>
                {gu ? "ડેટા લોડ થઈ શક્યો નથી" : "Could Not Load Uploads"}
              </AlertTitle>
              <AlertDescription className="space-y-3">
                <p className="break-words">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadInitial()}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover"
                >
                  {gu ? "ફરી પ્રયાસ કરો" : "Retry"}
                </button>
              </AlertDescription>
            </Alert>
          </FramePanel>
        ) : items.length === 0 ? (
          <FramePanel className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <FileText className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {gu ? "હજી સુધી કોઈ અપલોડ નથી" : "No uploads yet"}
              </p>
              <p className="text-xs text-muted-foreground break-words">
                {gu
                  ? "તમે અહીં તમારી PDF નોટ્સ અપલોડ કરીને અન્ય વિદ્યાર્થીઓને મદદ કરી શકો છો."
                  : "Share your first PDF study material to help fellow aspirants prepare."}
              </p>
            </div>
            {flags.uploadsEnabled && (
              <Link
                href="/preparation/materials/upload"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <Upload className="size-4 shrink-0" />
                <span>{gu ? "સામગ્રી અપલોડ કરો" : "Upload Study Material"}</span>
              </Link>
            )}
          </FramePanel>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              const isDeleting = deletingId === item.id;
              const canDelete =
                item.status !== "DELETE_PENDING" && item.status !== "PURGED";
              const reasonLabel = item.moderationReasonCode
                ? MODERATION_REASON_LABELS[item.moderationReasonCode]?.[locale] ??
                  item.moderationReasonCode
                : null;

              return (
                <FramePanel key={item.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="type-job-title break-words text-foreground">
                        {item.title}
                      </h2>
                      <p className="text-xs text-muted-foreground break-words">
                        {item.examTitle} • {CATEGORY_LABELS[item.category][locale]}{" "}
                        • {LANGUAGE_LABELS[item.language][locale]} •{" "}
                        <span className="tabular-nums">
                          {formatMaterialBytes(item.byteSize)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={getStatusBadgeVariant(item.status)}>
                        {STATUS_LABELS[item.status][locale]}
                      </Badge>
                      <Badge variant={getScanBadgeVariant(item.scanVerdict)}>
                        {SCAN_VERDICT_LABELS[item.scanVerdict][locale]}
                      </Badge>
                    </div>
                  </div>

                  {reasonLabel && (
                    <Alert variant="warning">
                      <AlertTriangle className="size-4" />
                      <AlertTitle>
                        {gu ? "સમીક્ષા કારણ" : "Moderation Reason"}
                      </AlertTitle>
                      <AlertDescription className="break-words">
                        {reasonLabel}
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {gu ? "અપલોડ તારીખ:" : "Uploaded:"}{" "}
                        <span className="tabular-nums text-foreground">
                          {formatIstDateTime(item.createdAtIso, locale)}
                        </span>
                      </span>
                      {item.accessExpiresAtIso && (
                        <span>
                          {gu ? "સમાપ્તિ તારીખ:" : "Expires:"}{" "}
                          <span className="tabular-nums text-foreground">
                            {formatIstDateTime(item.accessExpiresAtIso, locale)}
                          </span>
                        </span>
                      )}
                    </div>

                    {canDelete && (
                      <div className="flex flex-wrap items-center gap-2">
                        {isConfirming ? (
                          <>
                            <span className="text-xs font-medium text-destructive">
                              {gu ? "દૂર કરવાની પુષ્ટિ કરો?" : "Remove upload?"}
                            </span>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleConfirmDelete(item.id)}
                              className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-destructive px-3 text-xs font-medium text-destructive-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isDeleting
                                ? gu
                                  ? "દૂર થઈ રહ્યું છે..."
                                  : "Deleting..."
                                : gu
                                  ? "હા, દૂર કરો"
                                  : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {gu ? "રદ કરો" : "Cancel"}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                          >
                            <Trash2 className="size-3.5 shrink-0" />
                            <span>{gu ? "દૂર કરો" : "Delete"}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </FramePanel>
              );
            })}

            {nextCursor && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMore()}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadingMore
                    ? gu
                      ? "લોડ થઈ રહ્યું છે..."
                      : "Loading..."
                    : gu
                      ? "વધુ જુઓ"
                      : "Load More"}
                </button>
              </div>
            )}
          </div>
        )}
      </Frame>
    </div>
  );
}
