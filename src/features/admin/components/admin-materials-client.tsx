"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileText,
  Flag,
  Languages,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
  MaterialRetentionStateDto,
  MaterialScanVerdictDto,
  MaterialStatusDto,
} from "@/features/materials/types";
import type { MaterialsFeatureFlags } from "@/features/admin/types";

export interface AdminMaterialItem {
  id: string;
  examId: string;
  examTitle: string;
  title: string;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  byteSize: number;
  status: MaterialStatusDto;
  scanVerdict: MaterialScanVerdictDto;
  retentionState: MaterialRetentionStateDto;
  moderationReasonCode: string | null;
  createdAtIso: string;
  accessExpiresAtIso: string | null;
  reportCount: number;
}

export interface AdminMaterialReportItem {
  id: string;
  materialPublicId: string;
  materialTitle: string;
  materialStatus: MaterialStatusDto;
  reason: string;
  note: string | null;
  status: "OPEN" | "REVIEWED" | "DISMISSED";
  createdAtIso: string;
}

interface AdminMaterialsClientProps {
  flags: MaterialsFeatureFlags;
  dbConfigured: boolean;
  initialMaterials: AdminMaterialItem[];
  initialReports: AdminMaterialReportItem[];
}

type UiLang = "en" | "gu";
type StatusFilter =
  | "ALL"
  | "PENDING_REVIEW"
  | "QUARANTINED"
  | "APPROVED"
  | "HIDDEN"
  | "REJECTED";

const COPY = {
  en: {
    pageTitle: "Materials Moderation",
    pageSubtitle:
      "Review community study materials, scan verdicts, and abuse reports.",
    langToggle: "ગુજરાતી",
    disabledTitle: "Community uploads remain disabled (MATERIALS_ENABLED=false)",
    disabledBody:
      "Community study material uploads and public downloads are currently turned off by feature flag. Moderation actions will return FEATURE_DISABLED until MATERIALS_ENABLED=true.",
    enabledTitle: "Community materials feature flags active",
    enabledBody:
      "Review pending materials and user reports carefully before approving.",
    dbMissingTitle: "Database not configured",
    dbMissingBody:
      "Connect DATABASE_URL to load community materials and abuse reports.",
    flagEnabled: "Materials",
    flagUploads: "Uploads",
    flagDownloads: "Downloads",
    flagOn: "ON",
    flagOff: "OFF",
    materialsSection: "Community Materials Queue",
    materialsDesc:
      "Recent uploaded materials with scan status, retention state, and moderation controls.",
    reportsSection: "Material Abuse Reports",
    reportsDesc:
      "Flagged materials submitted for copyright, PII, leaked paper, or spam review.",
    filterAll: "All",
    filterPending: "Pending Review",
    filterQuarantined: "Quarantined",
    filterApproved: "Approved",
    filterHidden: "Hidden",
    filterRejected: "Rejected",
    reasonLabel: "Reason code (optional)",
    reasonPlaceholder: "e.g. COPYRIGHT_CLAIM or CLEAN_VERIFIED",
    approve: "Approve",
    reject: "Reject",
    hide: "Hide",
    processing: "Updating...",
    emptyMaterials: "No community materials match the selected filter.",
    resetFilter: "Show all materials",
    emptyReports: "No material reports have been filed.",
    reportsCount: "Reports",
    scanLabel: "Scan",
    retentionLabel: "Retention",
    sizeLabel: "Size",
    createdLabel: "Created",
    expiresLabel: "Access expires",
    noExpiry: "Unscheduled",
    actionSuccess: "Material status updated.",
    actionErrorFallback: "Moderation request failed.",
    statusLabels: {
      RESERVED: "Reserved",
      QUARANTINED: "Quarantined",
      PENDING_REVIEW: "Pending Review",
      APPROVED: "Approved",
      REJECTED: "Rejected",
      HIDDEN: "Hidden",
      EXPIRED: "Expired",
      DELETE_PENDING: "Delete Pending",
      PURGED: "Purged",
    } as Record<MaterialStatusDto, string>,
  },
  gu: {
    pageTitle: "સામગ્રી મોડરેશન",
    pageSubtitle:
      "સમુદાય અભ્યાસ સામગ્રી, સ્કેન પરિણામ અને દુરુપયોગ રિપોર્ટ્સની સમીક્ષા કરો.",
    langToggle: "English",
    disabledTitle: "સમુદાય અપલોડ બંધ છે (MATERIALS_ENABLED=false)",
    disabledBody:
      "ફીચર ફ્લેગ દ્વારા સમુદાય અભ્યાસ સામગ્રી અપલોડ અને જાહેર ડાઉનલોડ હાલમાં બંધ છે. MATERIALS_ENABLED=true ન થાય ત્યાં સુધી મોડરેશન ક્રિયાઓ FEATURE_DISABLED પરત કરશે.",
    enabledTitle: "સમુદાય સામગ્રી ફીચર ફ્લેગ્સ સક્રિય છે",
    enabledBody:
      "મંજૂરી આપતા પહેલાં પેન્ડિંગ સામગ્રી અને વપરાશકર્તા રિપોર્ટ્સની કાળજીપૂર્વક સમીક્ષા કરો.",
    dbMissingTitle: "ડેટાબેઝ કોન્ફિગર કરેલ નથી",
    dbMissingBody:
      "સમુદાય સામગ્રી અને રિપોર્ટ્સ લોડ કરવા માટે DATABASE_URL જોડો.",
    flagEnabled: "સામગ્રી",
    flagUploads: "અપલોડ",
    flagDownloads: "ડાઉનલોડ",
    flagOn: "ચાલુ",
    flagOff: "બંધ",
    materialsSection: "સમુદાય સામગ્રી કતાર",
    materialsDesc:
      "તાજેતરમાં અપલોડ થયેલ સામગ્રી, સ્કેન સ્થિતિ, રીટેન્શન અને મોડરેશન નિયંત્રણો.",
    reportsSection: "સામગ્રી દુરુપયોગ રિપોર્ટ્સ",
    reportsDesc:
      "કોપીરાઇટ, PII, લીક પેપર અથવા સ્પામ સમીક્ષા માટે ફ્લેગ કરેલ સામગ્રી.",
    filterAll: "બધા",
    filterPending: "સમીક્ષા બાકી",
    filterQuarantined: "ક્વોરેન્ટાઇન",
    filterApproved: "મંજૂર",
    filterHidden: "છુપાવેલ",
    filterRejected: "નકારાયેલ",
    reasonLabel: "કારણ કોડ (વૈકલ્પિક)",
    reasonPlaceholder: "દા.ત. COPYRIGHT_CLAIM અથવા CLEAN_VERIFIED",
    approve: "મંજૂર કરો",
    reject: "નકારો",
    hide: "છુપાવો",
    processing: "અપડેટ થઈ રહ્યું છે...",
    emptyMaterials: "પસંદ કરેલ ફિલ્ટર સાથે કોઈ સામગ્રી મળતી નથી.",
    resetFilter: "બધી સામગ્રી બતાવો",
    emptyReports: "કોઈ સામગ્રી રિપોર્ટ નોંધાયો નથી.",
    reportsCount: "રિપોર્ટ્સ",
    scanLabel: "સ્કેન",
    retentionLabel: "રીટેન્શન",
    sizeLabel: "કદ",
    createdLabel: "બનાવેલ",
    expiresLabel: "એક્સેસ સમાપ્તિ",
    noExpiry: "નિર્ધારિત નથી",
    actionSuccess: "સામગ્રી સ્થિતિ અપડેટ થઈ.",
    actionErrorFallback: "મોડરેશન વિનંતી નિષ્ફળ ગઈ.",
    statusLabels: {
      RESERVED: "અનામત",
      QUARANTINED: "ક્વોરેન્ટાઇન",
      PENDING_REVIEW: "સમીક્ષા બાકી",
      APPROVED: "મંજૂર",
      REJECTED: "નકારાયેલ",
      HIDDEN: "છુપાવેલ",
      EXPIRED: "સમાપ્ત",
      DELETE_PENDING: "કાઢી નાખવા બાકી",
      PURGED: "દૂર કરેલ",
    } as Record<MaterialStatusDto, string>,
  },
} as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusBadgeVariant(
  status: MaterialStatusDto
): React.ComponentProps<typeof Badge>["variant"] {
  switch (status) {
    case "APPROVED":
      return "success-light";
    case "PENDING_REVIEW":
    case "QUARANTINED":
    case "RESERVED":
      return "warning-light";
    case "REJECTED":
    case "HIDDEN":
    case "EXPIRED":
    case "DELETE_PENDING":
    case "PURGED":
      return "destructive-light";
    default:
      return "outline";
  }
}

function getScanBadgeVariant(
  verdict: MaterialScanVerdictDto
): React.ComponentProps<typeof Badge>["variant"] {
  switch (verdict) {
    case "CLEAN":
      return "success-light";
    case "INFECTED":
    case "SCAN_FAILED":
      return "destructive-light";
    default:
      return "info-light";
  }
}

function getReportBadgeVariant(
  status: AdminMaterialReportItem["status"]
): React.ComponentProps<typeof Badge>["variant"] {
  switch (status) {
    case "OPEN":
      return "warning-light";
    case "REVIEWED":
      return "success-light";
    case "DISMISSED":
      return "outline";
  }
}

export function AdminMaterialsClient({
  flags,
  dbConfigured,
  initialMaterials,
  initialReports,
}: AdminMaterialsClientProps) {
  const [lang, setLang] = React.useState<UiLang>("en");
  const [materials, setMaterials] =
    React.useState<AdminMaterialItem[]>(initialMaterials);
  const [reports] = React.useState<AdminMaterialReportItem[]>(initialReports);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [reasonCode, setReasonCode] = React.useState("");
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const t = COPY[lang];

  const filteredMaterials = React.useMemo(() => {
    if (statusFilter === "ALL") return materials;
    return materials.filter((item) => item.status === statusFilter);
  }, [materials, statusFilter]);

  async function handleModerate(
    materialPublicId: string,
    action: "APPROVE" | "REJECT" | "HIDE"
  ) {
    setPendingId(materialPublicId);
    setFeedback(null);

    try {
      const trimmedReason = reasonCode.trim();
      const response = await fetch(
        `/api/admin/materials/${encodeURIComponent(materialPublicId)}/moderate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            ...(trimmedReason.length >= 2 ? { reasonCode: trimmedReason } : {}),
          }),
        }
      );

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
        status?: MaterialStatusDto;
      } | null;

      if (!response.ok) {
        setFeedback({
          type: "error",
          message:
            data?.message ||
            data?.error ||
            `${t.actionErrorFallback} (${response.status})`,
        });
        return;
      }

      const nextStatus: MaterialStatusDto =
        data?.status ??
        (action === "APPROVE"
          ? "APPROVED"
          : action === "REJECT"
            ? "REJECTED"
            : "HIDDEN");

      setMaterials((prev) =>
        prev.map((item) =>
          item.id === materialPublicId
            ? {
                ...item,
                status: nextStatus,
                moderationReasonCode:
                  trimmedReason.length >= 2
                    ? trimmedReason
                    : item.moderationReasonCode,
              }
            : item
        )
      );

      setFeedback({
        type: "success",
        message: `${t.actionSuccess} (${t.statusLabels[nextStatus]})`,
      });
    } catch {
      setFeedback({
        type: "error",
        message: t.actionErrorFallback,
      });
    } finally {
      setPendingId(null);
    }
  }

  const filterOptions: Array<{ key: StatusFilter; label: string }> = [
    { key: "ALL", label: t.filterAll },
    { key: "PENDING_REVIEW", label: t.filterPending },
    { key: "QUARANTINED", label: t.filterQuarantined },
    { key: "APPROVED", label: t.filterApproved },
    { key: "HIDDEN", label: t.filterHidden },
    { key: "REJECTED", label: t.filterRejected },
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.pageSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
          aria-label={`Switch language to ${t.langToggle}`}
        >
          <Languages className="size-4 text-primary" aria-hidden="true" />
          <span>{t.langToggle}</span>
        </button>
      </div>

      <Alert variant={flags.enabled ? "info" : "warning"}>
        {flags.enabled ? (
          <CheckCircle2 aria-hidden="true" />
        ) : (
          <AlertTriangle aria-hidden="true" />
        )}
        <AlertTitle>
          {flags.enabled ? t.enabledTitle : t.disabledTitle}
        </AlertTitle>
        <AlertDescription>
          <p>{flags.enabled ? t.enabledBody : t.disabledBody}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge variant={flags.enabled ? "success-light" : "warning-light"}>
              {t.flagEnabled}: {flags.enabled ? t.flagOn : t.flagOff}
            </Badge>
            <Badge
              variant={flags.uploadsEnabled ? "success-light" : "outline"}
            >
              {t.flagUploads}: {flags.uploadsEnabled ? t.flagOn : t.flagOff}
            </Badge>
            <Badge
              variant={flags.downloadsEnabled ? "success-light" : "outline"}
            >
              {t.flagDownloads}: {flags.downloadsEnabled ? t.flagOn : t.flagOff}
            </Badge>
          </div>
        </AlertDescription>
      </Alert>

      {!dbConfigured ? (
        <Alert variant="destructive">
          <ShieldAlert aria-hidden="true" />
          <AlertTitle>{t.dbMissingTitle}</AlertTitle>
          <AlertDescription>{t.dbMissingBody}</AlertDescription>
        </Alert>
      ) : null}

      {feedback ? (
        <Alert variant={feedback.type === "error" ? "destructive" : "success"}>
          {feedback.type === "error" ? (
            <XCircle aria-hidden="true" />
          ) : (
            <CheckCircle2 aria-hidden="true" />
          )}
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      ) : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>{t.materialsSection}</FrameTitle>
          <FrameDescription>{t.materialsDesc}</FrameDescription>
        </FrameHeader>

        <FramePanel className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t.materialsSection}
            >
              {filterOptions.map((opt) => {
                const active = statusFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(opt.key)}
                    className={
                      active
                        ? "inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                        : "inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex min-w-0 flex-col gap-1 lg:w-72">
              <label
                htmlFor="moderation-reason-code"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.reasonLabel}
              </label>
              <input
                id="moderation-reason-code"
                type="text"
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                maxLength={64}
                placeholder={t.reasonPlaceholder}
                className="min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
          </div>

          {filteredMaterials.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-md border border-border bg-muted/40 p-4">
              <p className="text-sm text-muted-foreground">
                {t.emptyMaterials}
              </p>
              {statusFilter !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover"
                >
                  {t.resetFilter}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredMaterials.map((item) => {
                const isBusy = pendingId === item.id;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 rounded-md border border-border bg-card p-3 sm:p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <FileText
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <h2 className="min-w-0 break-words text-sm font-semibold text-foreground">
                            {item.title}
                          </h2>
                        </div>
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          {item.examTitle} · {item.category} · {item.language}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={getStatusBadgeVariant(item.status)}>
                          {t.statusLabels[item.status]}
                        </Badge>
                        <Badge variant={getScanBadgeVariant(item.scanVerdict)}>
                          {t.scanLabel}: {item.scanVerdict}
                        </Badge>
                        {item.reportCount > 0 ? (
                          <Badge variant="destructive-light">
                            {t.reportsCount}: {item.reportCount}
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {t.sizeLabel}: {formatBytes(item.byteSize)}
                      </span>
                      <span>
                        {t.retentionLabel}: {item.retentionState}
                      </span>
                      <span>
                        {t.createdLabel}: {item.createdAtIso.slice(0, 10)}
                      </span>
                      <span>
                        {t.expiresLabel}:{" "}
                        {item.accessExpiresAtIso
                          ? item.accessExpiresAtIso.slice(0, 10)
                          : t.noExpiry}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(item.id, "APPROVE")}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>{isBusy ? t.processing : t.approve}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(item.id, "HIDE")}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:pointer-events-none disabled:opacity-50"
                      >
                        <EyeOff className="size-4" aria-hidden="true" />
                        <span>{t.hide}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(item.id, "REJECT")}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-destructive/30 bg-card px-3 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-50"
                      >
                        <XCircle className="size-4" aria-hidden="true" />
                        <span>{t.reject}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>{t.reportsSection}</FrameTitle>
          <FrameDescription>{t.reportsDesc}</FrameDescription>
        </FrameHeader>

        <FramePanel className="flex flex-col gap-3">
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.emptyReports}</p>
          ) : (
            reports.map((report) => {
              const isBusy = pendingId === report.materialPublicId;
              return (
                <article
                  key={report.id}
                  className="flex flex-col gap-3 rounded-md border border-border bg-card p-3 sm:p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Flag
                          className="size-4 shrink-0 text-warning"
                          aria-hidden="true"
                        />
                        <h3 className="min-w-0 break-words text-sm font-semibold text-foreground">
                          {report.materialTitle}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {report.reason} · {report.createdAtIso.slice(0, 10)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={getReportBadgeVariant(report.status)}>
                        {report.status}
                      </Badge>
                      <Badge
                        variant={getStatusBadgeVariant(report.materialStatus)}
                      >
                        {t.statusLabels[report.materialStatus]}
                      </Badge>
                    </div>
                  </div>

                  {report.note ? (
                    <p className="break-words text-sm text-foreground">
                      {report.note}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleModerate(report.materialPublicId, "HIDE")
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:pointer-events-none disabled:opacity-50"
                    >
                      <EyeOff className="size-4" aria-hidden="true" />
                      <span>{isBusy ? t.processing : t.hide}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleModerate(report.materialPublicId, "REJECT")
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-destructive/30 bg-card px-3 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-50"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      <span>{t.reject}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </FramePanel>
      </Frame>
    </main>
  );
}
