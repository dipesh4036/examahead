"use client";

import * as React from "react";
import { CheckCircle2, EyeOff, RefreshCw, XCircle } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  fetchAdminMaterials,
  MaterialsApiClientError,
  moderateAdminMaterial,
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
  STATUS_LABELS,
} from "@/features/materials/i18n";
import { MATERIAL_CATEGORIES } from "@/features/materials/schema";
import type {
  AdminMaterialDto,
  MaterialScanVerdictDto,
  MaterialStatusDto,
} from "@/features/materials/types";

const ADMIN_STATUS_FILTERS: MaterialStatusDto[] = [
  "PENDING_REVIEW",
  "QUARANTINED",
  "APPROVED",
  "REJECTED",
  "HIDDEN",
  "EXPIRED",
  "DELETE_PENDING",
];

const ADMIN_VERDICT_FILTERS: MaterialScanVerdictDto[] = [
  "NOT_SCANNED",
  "CLEAN",
  "SCAN_FAILED",
  "INFECTED",
];

const REASON_CODES = Object.keys(MODERATION_REASON_LABELS);

export function AdminMaterialsModerationView({
  enabled,
  uploadsEnabled,
  downloadsEnabled,
  health,
}: {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
  health?: {
    storageConfigured: boolean;
    scannerConfigured: boolean;
    scanBacklog: number;
    cleanupBacklog: number;
  };
}) {
  const { locale } = useDashboard();
  const gu = locale === "gu";

  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [verdictFilter, setVerdictFilter] = React.useState<string>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  const [items, setItems] = React.useState<AdminMaterialDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(enabled);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = React.useState<{
    item: AdminMaterialDto;
    action: "REJECT" | "HIDE";
  } | null>(null);
  const [reasonCode, setReasonCode] = React.useState<string>("POLICY_VIOLATION");

  const loadQueue = React.useCallback(
    async (cursor?: string | null) => {
      if (!enabled) return;
      if (cursor) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchAdminMaterials({
          status: statusFilter !== "all" ? statusFilter : undefined,
          scanVerdict: verdictFilter !== "all" ? verdictFilter : undefined,
          category: categoryFilter !== "all" ? categoryFilter : undefined,
          cursor: cursor ?? undefined,
          limit: 20,
        });
        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
      } catch (err) {
        const code =
          err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
        setErrorMsg(mapMaterialApiError(code, locale));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [enabled, statusFilter, verdictFilter, categoryFilter, locale]
  );

  React.useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchAdminMaterials({
      status: statusFilter !== "all" ? statusFilter : undefined,
      scanVerdict: verdictFilter !== "all" ? verdictFilter : undefined,
      category: categoryFilter !== "all" ? categoryFilter : undefined,
      limit: 20,
    })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setNextCursor(res.nextCursor);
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
  }, [enabled, statusFilter, verdictFilter, categoryFilter, locale]);

  const handleApprove = async (item: AdminMaterialDto) => {
    if (busyId) return;
    setActionError(null);
    setBusyId(item.id);
    try {
      await moderateAdminMaterial(item.id, { action: "APPROVE" });
      await loadQueue(null);
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
      setActionError(mapMaterialApiError(code, locale));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRejectOrHide = async () => {
    if (!rejectTarget || busyId) return;
    setActionError(null);
    setBusyId(rejectTarget.item.id);
    try {
      await moderateAdminMaterial(rejectTarget.item.id, {
        action: rejectTarget.action,
        reasonCode,
      });
      setRejectTarget(null);
      await loadQueue(null);
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
      setActionError(mapMaterialApiError(code, locale));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={gu ? "સામગ્રી મોડરેશન" : "Materials moderation"}
        description={
          gu
            ? "સમુદાય PDF સામગ્રીની સુરક્ષા સ્કેન સ્થિતિ અને નીતિ સમીક્ષા કરો. સ્કેન CLEAN થયા વિના મંજૂરી શક્ય નથી."
            : "Review community PDFs, reports, and scan gates. Approval is blocked unless the server records a trusted CLEAN scan verdict."
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!enabled || loading}
            onClick={() => void loadQueue(null)}
            className="min-h-10 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>{gu ? "રિફ્રેશ" : "Refresh"}</span>
          </Button>
        }
      />

      {health ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={health.storageConfigured ? "teal" : "neutral"}>
            B2 Storage: {health.storageConfigured ? "Configured" : "Not configured"}
          </Badge>
          <Badge variant={health.scannerConfigured ? "teal" : "warning"}>
            ClamAV Scanner: {health.scannerConfigured ? "Configured" : "Blocked / Unconfigured"}
          </Badge>
          <Badge variant="neutral">Scan queue: {health.scanBacklog}</Badge>
          <Badge variant="neutral">Cleanup queue: {health.cleanupBacklog}</Badge>
        </div>
      ) : null}

      {!enabled ? (
        <Alert>
          <AlertTitle>
            {gu
              ? "સમુદાય સામગ્રી સુવિધા બંધ છે"
              : "Materials moderation queue is disabled"}
          </AlertTitle>
          <AlertDescription>
            {gu
              ? `સ્થિતિ — લાઇબ્રેરી: ${enabled ? "ચાલુ" : "બંધ"}, અપલોડ: ${uploadsEnabled ? "ચાલુ" : "બંધ"}, ડાઉનલોડ: ${downloadsEnabled ? "ચાલુ" : "બંધ"}.`
              : `Feature flags — Library: ${enabled ? "ON" : "OFF"}, Uploads: ${uploadsEnabled ? "ON" : "OFF"}, Downloads: ${downloadsEnabled ? "ON" : "OFF"}. Production flags remain disabled until Backblaze B2, scanner, and cleanup gates are approved.`}
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v ?? "all")}
            >
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter status">
                <SelectValue placeholder={gu ? "બધી સ્થિતિ" : "All statuses"}>
                  {statusFilter === "all"
                    ? gu
                      ? "બધી સ્થિતિ"
                      : "All statuses"
                    : (STATUS_LABELS[statusFilter as MaterialStatusDto]?.[
                        locale
                      ] ?? statusFilter)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {gu ? "બધી સ્થિતિ" : "All statuses"}
                </SelectItem>
                {ADMIN_STATUS_FILTERS.map((st) => (
                  <SelectItem key={st} value={st}>
                    {STATUS_LABELS[st][locale]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={verdictFilter}
              onValueChange={(v) => setVerdictFilter(v ?? "all")}
            >
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter scan verdict"
              >
                <SelectValue placeholder={gu ? "બધા સ્કેન" : "All scan states"}>
                  {verdictFilter === "all"
                    ? gu
                      ? "બધા સ્કેન"
                      : "All scan states"
                    : verdictFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {gu ? "બધા સ્કેન" : "All scan states"}
                </SelectItem>
                {ADMIN_VERDICT_FILTERS.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={categoryFilter}
              onValueChange={(v) => setCategoryFilter(v ?? "all")}
            >
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter category"
              >
                <SelectValue placeholder={gu ? "બધા પ્રકાર" : "All categories"}>
                  {categoryFilter === "all"
                    ? gu
                      ? "બધા પ્રકાર"
                      : "All categories"
                    : (CATEGORY_LABELS[
                        categoryFilter as keyof typeof CATEGORY_LABELS
                      ]?.[locale] ?? categoryFilter)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {gu ? "બધા પ્રકાર" : "All categories"}
                </SelectItem>
                {MATERIAL_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_LABELS[c][locale]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {actionError ? (
            <Alert variant="destructive">
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          ) : null}

          {loading ? (
            <LoadingState />
          ) : errorMsg ? (
            <ErrorState
              title={gu ? "ડેટા લોડ થઈ શક્યો નથી" : "Could not load moderation queue"}
              description={errorMsg}
              onRetry={() => void loadQueue(null)}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title={
                gu
                  ? "મોડરેશન કતારમાં કોઈ સામગ્રી નથી"
                  : "No materials match these filters"
              }
              description={
                gu
                  ? "ફિલ્ટર બદલો અથવા નવા અપલોડ્સ માટે રિફ્રેશ કરો."
                  : "Adjust filters or refresh when new uploads arrive."
              }
            />
          ) : (
            <Frame>
              <FramePanel className="divide-y divide-border p-0">
                {items.map((item) => {
                  const canApprove =
                    item.scanVerdict === "CLEAN" &&
                    (item.status === "PENDING_REVIEW" || item.status === "HIDDEN");
                  const canReject =
                    item.status === "QUARANTINED" ||
                    item.status === "PENDING_REVIEW" ||
                    item.status === "APPROVED" ||
                    item.status === "HIDDEN";
                  const canHide = item.status === "APPROVED";
                  const isBusy = busyId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 px-4 py-3.5 lg:flex-row lg:items-center"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <MaterialStatusBadge
                            status={item.status}
                            locale={locale}
                          />
                          <MaterialScanBadge
                            verdict={item.scanVerdict}
                            locale={locale}
                          />
                          <Badge variant="neutral">
                            {CATEGORY_LABELS[item.category][locale]}
                          </Badge>
                          <Badge variant="info">
                            {LANGUAGE_LABELS[item.language][locale]}
                          </Badge>
                          {item.reportCount > 0 ? (
                            <Badge variant="danger">
                              {item.reportCount}{" "}
                              {item.reportCount === 1 ? "report" : "reports"}
                            </Badge>
                          ) : null}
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
                            {gu ? "અપલોડ:" : "Created:"}{" "}
                            {formatIstDateTime(item.createdAtIso, locale)}
                          </span>
                          <span>
                            {gu ? "મર્યાદા:" : "Retention ceiling:"}{" "}
                            {formatIstDateTime(item.retentionDeadlineAtIso, locale)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={!canApprove || isBusy}
                          onClick={() => void handleApprove(item)}
                          title={
                            !canApprove
                              ? gu
                                ? "CLEAN સ્કેન અને સમીક્ષા સ્થિતિ જરૂરી છે"
                                : "Requires CLEAN scan verdict and reviewable status"
                              : undefined
                          }
                          className="min-h-9 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          <span>{gu ? "મંજૂર કરો" : "Approve"}</span>
                        </Button>

                        {canHide ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => {
                              setReasonCode("POLICY_VIOLATION");
                              setRejectTarget({ item, action: "HIDE" });
                            }}
                            className="min-h-9 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <EyeOff className="size-4" aria-hidden="true" />
                            <span>{gu ? "છુપાવો" : "Hide"}</span>
                          </Button>
                        ) : null}

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!canReject || isBusy}
                          onClick={() => {
                            setReasonCode("POLICY_VIOLATION");
                            setRejectTarget({ item, action: "REJECT" });
                          }}
                          className="min-h-9 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <XCircle className="size-4" aria-hidden="true" />
                          <span>{gu ? "નામંજૂર" : "Reject"}</span>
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
                onClick={() => void loadQueue(nextCursor)}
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
        </>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !busyId) setRejectTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {rejectTarget?.action === "HIDE"
                ? gu
                  ? "સામગ્રી છુપાવો"
                  : "Hide material from library"
                : gu
                  ? "સામગ્રી નામંજૂર કરો"
                  : "Reject material"}
            </DialogTitle>
            <DialogDescription>
              {gu
                ? `"${rejectTarget?.item.title ?? ""}" માટે મોડરેશન કારણ પસંદ કરો.`
                : `Select a required moderation reason code for "${rejectTarget?.item.title ?? ""}".`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-reason-code"
              className="text-xs font-medium text-foreground"
            >
              {gu ? "કારણ કોડ" : "Reason code"}
            </label>
            <Select
              value={reasonCode}
              onValueChange={(v) => setReasonCode(v ?? "POLICY_VIOLATION")}
            >
              <SelectTrigger id="admin-reason-code" className="w-full">
                <SelectValue>
                  {MODERATION_REASON_LABELS[reasonCode]?.[locale] ?? reasonCode}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {REASON_CODES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {MODERATION_REASON_LABELS[code][locale]} ({code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(busyId)}
              onClick={() => setRejectTarget(null)}
              className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {gu ? "રદ કરો" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={Boolean(busyId)}
              onClick={() => void handleConfirmRejectOrHide()}
              className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {busyId
                ? gu
                  ? "સાચવી રહ્યું છે..."
                  : "Saving..."
                : rejectTarget?.action === "HIDE"
                  ? gu
                    ? "છુપાવો"
                    : "Confirm hide"
                  : gu
                    ? "નામંજૂર કરો"
                    : "Confirm reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
