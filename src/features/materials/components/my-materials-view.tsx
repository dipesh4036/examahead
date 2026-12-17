"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, Upload } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/state-panels";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  fetchMyMaterials,
  MaterialsApiClientError,
  requestMaterialDeletion,
} from "@/features/materials/api-client";
import {
  MaterialScanBadge,
  MaterialStatusBadge,
} from "@/features/materials/components/material-status-badge";
import {
  CATEGORY_LABELS,
  formatIstDateTime,
  formatMaterialBytes,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  MODERATION_REASON_LABELS,
} from "@/features/materials/i18n";
import type { OwnerMaterialDto } from "@/features/materials/types";

export function MyMaterialsView({
  enabled,
  uploadsEnabled,
}: {
  enabled: boolean;
  uploadsEnabled: boolean;
}) {
  const router = useRouter();
  const { locale } = useDashboard();
  const gu = locale === "gu";
  const [items, setItems] = React.useState<OwnerMaterialDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(enabled);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<OwnerMaterialDto | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const loadMine = React.useCallback(
    async (cursor?: string | null) => {
      if (!enabled) return;
      if (cursor) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchMyMaterials({
          cursor: cursor ?? undefined,
          limit: 20,
        });
        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor ?? null);
      } catch (err) {
        const code =
          err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
        setErrorMsg(mapMaterialApiError(code, locale));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [enabled, locale]
  );

  React.useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchMyMaterials({ limit: 20 })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setNextCursor(res.nextCursor ?? null);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        const code =
          err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
        setErrorMsg(mapMaterialApiError(code, locale));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, locale]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await requestMaterialDeletion(deleteTarget.id);
      setDeleteTarget(null);
      await loadMine(null);
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
      setDeleteError(mapMaterialApiError(code, locale));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={gu ? "મારા અપલોડ્સ" : "My uploads"}
        description={
          gu
            ? "તમારી શેર કરેલી PDF સામગ્રીની સમીક્ષા સ્થિતિ અને સમાપ્તિ ટ્રૅક કરો."
            : "Track moderation status, scan checks, and expiry of PDFs you shared anonymously."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/preparation/materials"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{gu ? "લાઇબ્રેરી" : "Library"}</span>
            </Link>
            {uploadsEnabled ? (
              <Link
                href="/preparation/materials/upload"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
              >
                <Upload className="size-4" aria-hidden="true" />
                <span>{gu ? "PDF શેર કરો" : "Share PDF"}</span>
              </Link>
            ) : null}
          </div>
        }
      />

      {!enabled ? (
        <Alert>
          <AlertTitle>
            {gu ? "સુવિધા હાલમાં બંધ છે" : "Study materials feature is disabled"}
          </AlertTitle>
          <AlertDescription>
            {gu
              ? "હાલમાં અપલોડ્સ અને સામગ્રી વ્યવસ્થાપન બંધ છે."
              : "Study materials management is currently disabled pending launch gates."}
          </AlertDescription>
        </Alert>
      ) : loading ? (
        <LoadingState />
      ) : errorMsg ? (
        <ErrorState
          title={gu ? "અપલોડ્સ લોડ થઈ શક્યા નથી" : "Could not load your uploads"}
          description={errorMsg}
          onRetry={() => void loadMine(null)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={gu ? "કોઈ અપલોડ્સ નથી" : "No uploads yet"}
          description={
            gu
              ? "તમે હજી સુધી કોઈ અભ્યાસ સામગ્રી શેર કરી નથી."
              : "PDFs you share anonymously will appear here with their review status."
          }
          actionLabel={
            uploadsEnabled ? (gu ? "PDF શેર કરો" : "Share PDF") : undefined
          }
          onAction={
            uploadsEnabled
              ? () => router.push("/preparation/materials/upload")
              : undefined
          }
        />
      ) : (
        <Frame>
          <FramePanel className="divide-y divide-border p-0">
            {items.map((item) => {
              const canDelete = item.status !== "DELETE_PENDING" && item.status !== "PURGED";
              const reasonText = item.moderationReasonCode
                ? (MODERATION_REASON_LABELS[item.moderationReasonCode]?.[locale] ??
                  item.moderationReasonCode)
                : null;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <MaterialStatusBadge status={item.status} locale={locale} />
                      <MaterialScanBadge verdict={item.scanVerdict} locale={locale} />
                      <Badge variant="neutral">
                        {CATEGORY_LABELS[item.category][locale]}
                      </Badge>
                      <Badge variant="info">
                        {LANGUAGE_LABELS[item.language][locale]}
                      </Badge>
                    </div>

                    <p className="text-sm font-semibold text-foreground break-words">
                      {item.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{item.examTitle}</span>
                      <span className="tabular-nums">
                        {formatMaterialBytes(item.byteSize)}
                      </span>
                      <span>
                        {gu ? "અપલોડ:" : "Uploaded:"}{" "}
                        {formatIstDateTime(item.createdAtIso, locale)}
                      </span>
                      {item.accessExpiresAtIso ? (
                        <span>
                          {gu ? "સમાપ્તિ:" : "Expires:"}{" "}
                          {formatIstDateTime(item.accessExpiresAtIso, locale)}
                        </span>
                      ) : null}
                    </div>

                    {reasonText ? (
                      <p className="text-xs text-muted-foreground">
                        {gu ? "કારણ:" : "Reason:"} {reasonText}
                      </p>
                    ) : null}

                    {item.status === "DELETE_PENDING" ? (
                      <p className="text-xs text-muted-foreground">
                        {gu
                          ? "લાઇબ્રેરીમાંથી છુપાવેલ છે અને કાયમી નિકાલ માટે કતારમાં છે."
                          : "Hidden from library and queued for permanent storage removal."}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!canDelete}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(item);
                      }}
                      className="min-h-10 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span>{gu ? "દૂર કરો" : "Remove"}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </FramePanel>
        </Frame>
      )}

      {nextCursor ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingMore}
            onClick={() => void loadMine(nextCursor)}
            className="min-h-10 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
          >
            {loadingMore
              ? gu
                ? "લોડ થઈ રહ્યું છે..."
                : "Loading..."
              : gu
                ? "વધુ લોડ કરો"
                : "Load more"}
          </Button>
        </div>
      ) : null}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {gu ? "સામગ્રી દૂર કરવાની ખાતરી કરો" : "Remove uploaded material?"}
            </DialogTitle>
            <DialogDescription>
              {gu
                ? `"${deleteTarget?.title ?? ""}" ને લાઇબ્રેરીમાંથી તરત જ છુપાવવામાં આવશે અને કાયમી નિકાલ માટે કતારમાં મૂકવામાં આવશે.`
                : `"${deleteTarget?.title ?? ""}" will be hidden from the library immediately and queued for permanent storage removal.`}
            </DialogDescription>
          </DialogHeader>

          {deleteError ? (
            <Alert variant="destructive">
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {gu ? "રદ કરો" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() => void confirmDelete()}
              className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {deleting
                ? gu
                  ? "પ્રક્રિયા ચાલુ..."
                  : "Removing..."
                : gu
                  ? "હા, દૂર કરો"
                  : "Confirm removal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
