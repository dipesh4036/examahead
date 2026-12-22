"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  Bell,
  CheckCircle2,
  Database,
  ExternalLink,
  FileWarning,
  FolderKanban,
  Languages,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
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
import { Switch } from "@/components/reui/switch";
import type {
  AdminDashboardSnapshot,
  AdminRecruitmentRow,
  AdminSourceRow,
  AdminVerificationIssueRow,
  CompliancePermission,
} from "@/features/admin/types";

type TabId = "overview" | "recruitments" | "sources" | "reports" | "notifications";
type Lang = "en" | "gu";
type RecruitmentSort = "updated_desc" | "updated_asc" | "title_asc" | "vacancies_desc";
type IssueFilter = "all" | "open" | "resolved";

const PAGE_SIZE = 10;

const COPY = {
  en: {
    pageTitle: "Admin & Data Health",
    pageDesc: "Monitor ingestion pipelines, field completeness, compliance, and verification queues.",
    materialsLink: "Materials Moderation",
    refresh: "Refresh",
    langToggle: "ગુજરાતી",
    dbWarningTitle: "Database not configured",
    dbWarningDesc: "Showing compliance registry defaults. Connect DATABASE_URL for live operational metrics.",
    tabs: {
      overview: "Overview & Data Health",
      recruitments: "Recruitments",
      sources: "Sources",
      reports: "Reports",
      notifications: "Notifications",
    },
    kpis: {
      totalRecruitments: "Total Recruitments",
      activeRecruitments: "Active Recruitments",
      pendingReview: "Pending Review",
      failedExtractions: "Failed Extractions",
      openIssues: "Open Issues",
      duplicateGroups: "Duplicate Groups",
    },
    completenessTitle: "Field Completeness",
    completenessDesc: "Coverage across all tracked recruitment records.",
    recentRunsTitle: "Recent Scrape Runs",
    recentRunsDesc: "Latest 15 source discovery and ingestion runs.",
    failedExtractionsTitle: "Failed Extraction Jobs",
    failedExtractionsDesc: "Latest 15 extraction failures requiring inspection.",
    recruitmentsTitle: "Recruitment Verification & Publishing",
    recruitmentsDesc: "Top 50 recently updated records with evidence status.",
    sourcesTitle: "Source Compliance & Ingestion",
    sourcesDesc: "All 10 official portals merged with compliance permissions.",
    reportsTitle: "Verification Issues",
    reportsDesc: "Open and recently resolved data quality issues.",
    notificationsTitle: "Notification Queue & Subscriptions",
    notificationsDesc: "Aggregated dispatch counts without subscriber PII or keys.",
    searchPlaceholder: "Search...",
    prev: "Previous",
    next: "Next",
    noResults: "No matching records found.",
    clearFilters: "Clear filters",
    verify: "Verify",
    unpublish: "Unpublish",
    republish: "Republish",
    confirm: "Confirm",
    cancel: "Cancel",
    reasonPlaceholder: "Reason (min 5 characters)...",
    syncNow: "Sync Source",
    confirmSync: "Confirm Sync",
    resolve: "Resolve",
    reopen: "Reopen",
    confirmResolve: "Confirm Resolve",
    confirmReopen: "Confirm Reopen",
    dispatchPending: "Dispatch Pending",
    retryFailed: "Retry Failed",
    confirmAction: "Confirm Action",
    activeSubscribers: "Active Push Subscribers",
    queuePending: "Pending",
    queueSent: "Sent",
    queueFailed: "Failed",
    queueSuppressed: "Suppressed",
    lastUpdated: "Snapshot generated",
  },
  gu: {
    pageTitle: "એડમિન અને ડેટા હેલ્થ",
    pageDesc: "ઇન્જેશન પાઇપલાઇન, ફીલ્ડ પૂર્ણતા, કમ્પ્લાયન્સ અને વેરિફિકેશન કતારનું નિરીક્ષણ કરો.",
    materialsLink: "મટિરિયલ્સ મોડરેશન",
    refresh: "રિફ્રેશ",
    langToggle: "English",
    dbWarningTitle: "ડેટાબેઝ કોન્ફિગર કરેલ નથી",
    dbWarningDesc: "કમ્પ્લાયન્સ રજિસ્ટ્રી ડિફોલ્ટ્સ બતાવે છે. લાઇવ મેટ્રિક્સ માટે DATABASE_URL જોડો.",
    tabs: {
      overview: "ઓવરવ્યૂ અને ડેટા હેલ્થ",
      recruitments: "ભરતીઓ",
      sources: "સ્રોતો",
      reports: "રિપોર્ટ્સ",
      notifications: "નોટિફિકેશન્સ",
    },
    kpis: {
      totalRecruitments: "કુલ ભરતીઓ",
      activeRecruitments: "સક્રિય ભરતીઓ",
      pendingReview: "સમીક્ષા બાકી",
      failedExtractions: "નિષ્ફળ એક્સટ્રેક્શન",
      openIssues: "ખુલ્લી સમસ્યાઓ",
      duplicateGroups: "ડુપ્લિકેટ જૂથો",
    },
    completenessTitle: "ફીલ્ડ પૂર્ણતા",
    completenessDesc: "તમામ ભરતી રેકોર્ડ્સમાં ડેટા કવરેજ.",
    recentRunsTitle: "તાજેતરના સ્ક્રેપ રન",
    recentRunsDesc: "છેલ્લા 15 સ્રોત ડિસ્કવરી અને ઇન્જેશન રન.",
    failedExtractionsTitle: "નિષ્ફળ એક્સટ્રેક્શન જોબ્સ",
    failedExtractionsDesc: "તપાસની જરૂર હોય તેવી છેલ્લી 15 નિષ્ફળ જોબ્સ.",
    recruitmentsTitle: "ભરતી ચકાસણી અને પ્રકાશન",
    recruitmentsDesc: "પુરાવા સ્થિતિ સાથે ટોચના 50 અપડેટેડ રેકોર્ડ્સ.",
    sourcesTitle: "સ્રોત કમ્પ્લાયન્સ અને ઇન્જેશન",
    sourcesDesc: "કમ્પ્લાયન્સ પરવાનગીઓ સાથે તમામ 10 સત્તાવાર પોર્ટલ.",
    reportsTitle: "વેરિફિકેશન સમસ્યાઓ",
    reportsDesc: "ખુલ્લી અને તાજેતરમાં ઉકેલાયેલી ડેટા ગુણવત્તા સમસ્યાઓ.",
    notificationsTitle: "નોટિફિકેશન કતાર અને સબ્સ્ક્રિપ્શન",
    notificationsDesc: "સબ્સ્ક્રાઇબર PII કે કી વિના એકત્રિત આંકડા.",
    searchPlaceholder: "શોધો...",
    prev: "પાછળ",
    next: "આગળ",
    noResults: "કોઈ મેળ ખાતા રેકોર્ડ મળ્યા નથી.",
    clearFilters: "ફિલ્ટર સાફ કરો",
    verify: "ચકાસો",
    unpublish: "અનપબ્લિશ",
    republish: "પુનઃપ્રકાશિત",
    confirm: "પુષ્ટિ કરો",
    cancel: "રદ કરો",
    reasonPlaceholder: "કારણ (ઓછામાં ઓછા 5 અક્ષરો)...",
    syncNow: "સિંક કરો",
    confirmSync: "સિંક પુષ્ટિ કરો",
    resolve: "ઉકેલો",
    reopen: "ફરી ખોલો",
    confirmResolve: "ઉકેલ પુષ્ટિ કરો",
    confirmReopen: "ફરી ખોલવાની પુષ્ટિ",
    dispatchPending: "બાકી મોકલો",
    retryFailed: "નિષ્ફળ ફરી પ્રયાસ",
    confirmAction: "ક્રિયા પુષ્ટિ કરો",
    activeSubscribers: "સક્રિય પુશ સબ્સ્ક્રાઇબર્સ",
    queuePending: "બાકી",
    queueSent: "મોકલેલ",
    queueFailed: "નિષ્ફળ",
    queueSuppressed: "દબાવેલ",
    lastUpdated: "સ્નેપશોટ સમય",
  },
} as const;

function formatIsoDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function getPermissionBadgeVariant(
  permission: CompliancePermission
): "success-light" | "destructive-light" | "warning-light" | "secondary" {
  switch (permission) {
    case "ALLOWED":
      return "success-light";
    case "RESTRICTED":
      return "destructive-light";
    case "PERMISSION_REQUIRED":
      return "warning-light";
    default:
      return "secondary";
  }
}

function getVerificationBadgeVariant(
  state: string
): "success-light" | "warning-light" | "destructive-light" | "info-light" | "secondary" {
  switch (state) {
    case "VERIFIED":
      return "success-light";
    case "NEEDS_REVIEW":
      return "warning-light";
    case "FAILED":
      return "destructive-light";
    case "PENDING":
      return "info-light";
    default:
      return "secondary";
  }
}

function getStatusBadgeVariant(
  status: string
): "success-light" | "destructive-light" | "warning-light" | "info-light" | "secondary" {
  const normalized = status.toLowerCase();
  if (normalized === "success" || normalized === "completed" || normalized === "ok") {
    return "success-light";
  }
  if (normalized === "failed" || normalized === "error") {
    return "destructive-light";
  }
  if (normalized === "running" || normalized === "pending") {
    return "info-light";
  }
  if (normalized === "partial" || normalized === "warning") {
    return "warning-light";
  }
  return "secondary";
}

function isUnpublished(rec: AdminRecruitmentRow): boolean {
  const unpub = rec.fieldEvidenceJson?._unpublish;
  if (unpub && typeof unpub === "object" && !Array.isArray(unpub)) {
    return Boolean((unpub as { unpublished?: boolean }).unpublished);
  }
  return false;
}

export function AdminDashboardClient({
  initialSnapshot,
}: {
  initialSnapshot: AdminDashboardSnapshot;
}) {
  const router = useRouter();
  const [lang, setLang] = React.useState<Lang>("en");
  const [activeTab, setActiveTab] = React.useState<TabId>("overview");
  const [snapshot, setSnapshot] = React.useState<AdminDashboardSnapshot>(initialSnapshot);

  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "destructive" | "info";
    title: string;
    description: string;
  } | null>(null);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);

  // Recruitments tab state
  const [recSearch, setRecSearch] = React.useState("");
  const [recStateFilter, setRecStateFilter] = React.useState<string>("ALL");
  const [recSort, setRecSort] = React.useState<RecruitmentSort>("updated_desc");
  const [recPage, setRecPage] = React.useState(1);
  const [unpublishDraft, setUnpublishDraft] = React.useState<{
    id: string;
    action: "unpublish" | "republish";
    reason: string;
  } | null>(null);

  // Sources tab state
  const [sourceSearch, setSourceSearch] = React.useState("");
  const [confirmSyncCode, setConfirmSyncCode] = React.useState<string | null>(null);

  // Reports tab state
  const [issueSearch, setIssueSearch] = React.useState("");
  const [issueFilter, setIssueFilter] = React.useState<IssueFilter>("open");
  const [issuePage, setIssuePage] = React.useState(1);
  const [confirmIssueId, setConfirmIssueId] = React.useState<string | null>(null);

  // Notifications tab state
  const [confirmNotifAction, setConfirmNotifAction] = React.useState<
    "dispatch" | "retry_failed" | null
  >(null);

  const t = COPY[lang];

  const [prevInitialSnapshot, setPrevInitialSnapshot] =
    React.useState<AdminDashboardSnapshot>(initialSnapshot);
  if (initialSnapshot !== prevInitialSnapshot) {
    setPrevInitialSnapshot(initialSnapshot);
    setSnapshot(initialSnapshot);
  }

  const filteredRecruitments = React.useMemo(() => {
    const query = recSearch.trim().toLowerCase();
    const list = snapshot.recruitments.filter((rec) => {
      if (recStateFilter !== "ALL" && rec.verificationState !== recStateFilter) {
        return false;
      }
      if (!query) return true;
      return (
        rec.title.toLowerCase().includes(query) ||
        (rec.titleGu ?? "").toLowerCase().includes(query) ||
        rec.adNumber.toLowerCase().includes(query) ||
        rec.authority.code.toLowerCase().includes(query) ||
        rec.department.toLowerCase().includes(query)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (recSort === "updated_asc") {
        return a.updatedAt.localeCompare(b.updatedAt);
      }
      if (recSort === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (recSort === "vacancies_desc") {
        return (b.vacancy?.total ?? -1) - (a.vacancy?.total ?? -1);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
    return sorted;
  }, [snapshot.recruitments, recSearch, recStateFilter, recSort]);

  const recTotalPages = Math.max(1, Math.ceil(filteredRecruitments.length / PAGE_SIZE));
  const pagedRecruitments = filteredRecruitments.slice(
    (recPage - 1) * PAGE_SIZE,
    recPage * PAGE_SIZE
  );

  const filteredSources = React.useMemo(() => {
    const query = sourceSearch.trim().toLowerCase();
    if (!query) return snapshot.sources;
    return snapshot.sources.filter(
      (s) =>
        s.code.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.officialDomain.toLowerCase().includes(query)
    );
  }, [snapshot.sources, sourceSearch]);

  const filteredIssues = React.useMemo(() => {
    const query = issueSearch.trim().toLowerCase();
    return snapshot.issues.filter((issue) => {
      if (issueFilter === "open" && issue.resolved) return false;
      if (issueFilter === "resolved" && !issue.resolved) return false;
      if (!query) return true;
      return (
        issue.recruitmentTitle.toLowerCase().includes(query) ||
        issue.authorityCode.toLowerCase().includes(query) ||
        issue.field.toLowerCase().includes(query) ||
        issue.message.toLowerCase().includes(query)
      );
    });
  }, [snapshot.issues, issueSearch, issueFilter]);

  const issueTotalPages = Math.max(1, Math.ceil(filteredIssues.length / PAGE_SIZE));
  const pagedIssues = filteredIssues.slice(
    (issuePage - 1) * PAGE_SIZE,
    issuePage * PAGE_SIZE
  );

  async function callAdminApi(
    key: string,
    url: string,
    body: Record<string, unknown>,
    successTitle: string,
    onSuccess?: () => void
  ) {
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setFeedback({
          variant: "destructive",
          title: "Request failed",
          description: data.error ?? data.message ?? `HTTP ${res.status} from ${url}`,
        });
        return;
      }
      setFeedback({
        variant: "success",
        title: successTitle,
        description: data.message ?? "Operation completed successfully.",
      });
      onSuccess?.();
      router.refresh();
    } catch (err) {
      setFeedback({
        variant: "destructive",
        title: "Network error",
        description: err instanceof Error ? err.message : "Unable to reach server.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleVerifyRecruitment(rec: AdminRecruitmentRow) {
    await callAdminApi(
      `verify:${rec.id}`,
      "/api/admin/recruitments",
      {
        action: "verify",
        recruitmentId: rec.id,
        expectedUpdatedAt: rec.updatedAt,
      },
      `Verified ${rec.authority.code} ${rec.adNumber}`,
      () => {
        setSnapshot((prev) => ({
          ...prev,
          recruitments: prev.recruitments.map((item) =>
            item.id === rec.id ? { ...item, verificationState: "VERIFIED" } : item
          ),
        }));
      }
    );
  }

  async function handleSubmitUnpublish() {
    if (!unpublishDraft) return;
    const reason = unpublishDraft.reason.trim();
    if (reason.length < 5) {
      setFeedback({
        variant: "destructive",
        title: "Reason required",
        description: "Please provide a reason of at least 5 characters.",
      });
      return;
    }

    const { id, action } = unpublishDraft;
    await callAdminApi(
      `unpublish:${id}`,
      "/api/admin/unpublish",
      { action, recruitmentId: id, reason },
      action === "unpublish" ? "Recruitment unpublished" : "Recruitment republished",
      () => {
        setSnapshot((prev) => ({
          ...prev,
          recruitments: prev.recruitments.map((item) =>
            item.id === id
              ? {
                  ...item,
                  fieldEvidenceJson: {
                    ...(item.fieldEvidenceJson ?? {}),
                    _unpublish: {
                      unpublished: action === "unpublish",
                      reason,
                      updatedAt: new Date().toISOString(),
                    },
                  },
                }
              : item
          ),
        }));
        setUnpublishDraft(null);
      }
    );
  }

  async function handleToggleSource(source: AdminSourceRow, enabled: boolean) {
    await callAdminApi(
      `toggle:${source.code}`,
      "/api/admin/sources",
      { action: "toggle", code: source.code, enabled },
      `${source.code} ${enabled ? "enabled" : "disabled"}`,
      () => {
        setSnapshot((prev) => ({
          ...prev,
          sources: prev.sources.map((item) =>
            item.code === source.code ? { ...item, enabled } : item
          ),
        }));
      }
    );
  }

  async function handleSyncSource(code: string) {
    await callAdminApi(
      `sync:${code}`,
      "/api/admin/sources",
      { action: "sync", code },
      `Sync triggered for ${code}`,
      () => {
        setConfirmSyncCode(null);
      }
    );
  }

  async function handleToggleIssue(issue: AdminVerificationIssueRow) {
    const nextResolved = !issue.resolved;
    await callAdminApi(
      `issue:${issue.id}`,
      "/api/admin/reports",
      {
        action: nextResolved ? "resolve" : "reopen",
        issueId: issue.id,
      },
      nextResolved ? "Issue marked resolved" : "Issue reopened",
      () => {
        setSnapshot((prev) => ({
          ...prev,
          issues: prev.issues.map((item) =>
            item.id === issue.id ? { ...item, resolved: nextResolved } : item
          ),
        }));
        setConfirmIssueId(null);
      }
    );
  }

  async function handleNotificationAction(action: "dispatch" | "retry_failed") {
    await callAdminApi(
      `notif:${action}`,
      "/api/admin/notifications",
      { action },
      action === "dispatch" ? "Notification dispatch triggered" : "Failed jobs queued for retry",
      () => {
        setConfirmNotifAction(null);
      }
    );
  }

  const completenessMetrics = Object.values(snapshot.fieldCompleteness);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-3 py-4 sm:px-6 sm:py-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page-heading text-foreground">{t.pageTitle}</h1>
            <Badge variant="primary-light">Admin</Badge>
          </div>
          <p className="type-meta text-muted-foreground">{t.pageDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/materials"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
          >
            <FolderKanban className="size-3.5 text-primary" aria-hidden="true" />
            <span>{t.materialsLink}</span>
          </Link>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
          >
            <Languages className="size-3.5 text-primary" aria-hidden="true" />
            <span>{t.langToggle}</span>
          </button>

          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover motion-reduce:transition-none"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>{t.refresh}</span>
          </button>
        </div>
      </div>

      {/* DB not configured notice */}
      {!snapshot.dbConfigured && (
        <Alert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle>{t.dbWarningTitle}</AlertTitle>
          <AlertDescription>{t.dbWarningDesc}</AlertDescription>
        </Alert>
      )}

      {/* Action feedback */}
      {feedback && (
        <div role="status" aria-live="polite">
          <Alert variant={feedback.variant}>
            {feedback.variant === "destructive" ? (
              <ShieldAlert aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
            <AlertTitle>{feedback.title}</AlertTitle>
            <AlertDescription>{feedback.description}</AlertDescription>
          </Alert>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.totalRecruitments}
              </span>
              <span className="text-xl font-bold tabular-nums text-foreground">
                {snapshot.counts.totalRecruitments}
              </span>
            </div>
          </FramePanel>
        </Frame>

        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.activeRecruitments}
              </span>
              <span className="text-xl font-bold tabular-nums text-primary">
                {snapshot.counts.activeRecruitments}
              </span>
            </div>
          </FramePanel>
        </Frame>

        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.pendingReview}
              </span>
              <span className="text-xl font-bold tabular-nums text-foreground">
                {snapshot.counts.pendingReviewCount}
              </span>
            </div>
          </FramePanel>
        </Frame>

        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.failedExtractions}
              </span>
              <span className="text-xl font-bold tabular-nums text-foreground">
                {snapshot.counts.failedExtractionCount}
              </span>
            </div>
          </FramePanel>
        </Frame>

        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.openIssues}
              </span>
              <span className="text-xl font-bold tabular-nums text-foreground">
                {snapshot.counts.openIssuesCount}
              </span>
            </div>
          </FramePanel>
        </Frame>

        <Frame spacing="sm">
          <FramePanel>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t.kpis.duplicateGroups}
              </span>
              <span className="text-xl font-bold tabular-nums text-foreground">
                {snapshot.counts.duplicateGroupCount}
              </span>
            </div>
          </FramePanel>
        </Frame>
      </div>

      {/* 5-Tab Navigation */}
      <nav
        aria-label="Admin sections"
        className="flex gap-1.5 overflow-x-auto border-b border-border pb-2"
      >
        {(
          [
            "overview",
            "recruitments",
            "sources",
            "reports",
            "notifications",
          ] as const
        ).map((tabId) => {
          const isActive = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveTab(tabId)}
              className={
                isActive
                  ? "min-h-11 shrink-0 rounded-md bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground transition-colors motion-reduce:transition-none"
                  : "min-h-11 shrink-0 rounded-md px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground motion-reduce:transition-none"
              }
            >
              {t.tabs[tabId]}
            </button>
          );
        })}
      </nav>

      {/* Tab 1: Overview & Data Health */}
      {activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          <Frame spacing="sm">
            <FrameHeader>
              <FrameTitle>{t.completenessTitle}</FrameTitle>
              <FrameDescription>{t.completenessDesc}</FrameDescription>
            </FrameHeader>
            <FramePanel>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {completenessMetrics.map((metric) => (
                  <div
                    key={metric.key}
                    className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-background p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-foreground">
                        {lang === "gu" ? metric.labelGu : metric.labelEn}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-primary">
                        {metric.percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, Math.max(0, metric.percentage))}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {metric.count} / {metric.total}
                    </span>
                  </div>
                ))}
              </div>
            </FramePanel>
          </Frame>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Recent Scrape Runs */}
            <Frame spacing="sm">
              <FrameHeader>
                <FrameTitle>{t.recentRunsTitle}</FrameTitle>
                <FrameDescription>{t.recentRunsDesc}</FrameDescription>
              </FrameHeader>
              <FramePanel>
                {snapshot.recentRuns.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">{t.noResults}</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {snapshot.recentRuns.map((run) => (
                      <li
                        key={run.id}
                        className="flex flex-col gap-1.5 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {run.sourceCode}
                            </span>
                            <Badge variant={getStatusBadgeVariant(run.status)}>
                              {run.status}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatIsoDate(run.startedAt)}
                          </span>
                          {run.errorSummary && (
                            <span className="text-xs text-destructive-foreground">
                              {run.errorSummary}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-muted-foreground">
                          <span>Discovered: {run.recordsDiscovered}</span>
                          <span>Published: {run.recordsPublished}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </FramePanel>
            </Frame>

            {/* Failed Extractions */}
            <Frame spacing="sm">
              <FrameHeader>
                <FrameTitle>{t.failedExtractionsTitle}</FrameTitle>
                <FrameDescription>{t.failedExtractionsDesc}</FrameDescription>
              </FrameHeader>
              <FramePanel>
                {snapshot.failedExtractions.length === 0 ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                    <ShieldCheck className="size-4 text-success" aria-hidden="true" />
                    <span>No failed extraction jobs.</span>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {snapshot.failedExtractions.map((job) => (
                      <li
                        key={job.id}
                        className="flex flex-col gap-1.5 rounded-md border border-border bg-background p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-medium text-foreground">
                            {job.recruitmentTitle ?? job.sourceDocumentUrl}
                          </span>
                          <Badge variant="destructive-light">
                            Attempts: {job.attempts}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{job.model}</span>
                          <span>•</span>
                          <span>{job.schemaVersion}</span>
                          <span>•</span>
                          <span>{formatIsoDate(job.createdAt)}</span>
                        </div>
                        {job.errorMessage && (
                          <p className="text-xs text-destructive-foreground">
                            {job.errorMessage}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </FramePanel>
            </Frame>
          </div>
        </div>
      )}

      {/* Tab 2: Recruitments */}
      {activeTab === "recruitments" && (
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle>{t.recruitmentsTitle}</FrameTitle>
            <FrameDescription>{t.recruitmentsDesc}</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <div className="flex flex-col gap-4">
              {/* Search, Filter, Sort toolbar */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative min-w-0 flex-1 lg:max-w-sm">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={recSearch}
                    onChange={(e) => {
                      setRecSearch(e.target.value);
                      setRecPage(1);
                    }}
                    placeholder={t.searchPlaceholder}
                    aria-label="Search recruitments"
                    className="min-h-11 w-full rounded-md border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(["ALL", "PENDING", "NEEDS_REVIEW", "VERIFIED", "FAILED"] as const).map(
                    (state) => (
                      <button
                        key={state}
                        type="button"
                        aria-pressed={recStateFilter === state}
                        onClick={() => {
                          setRecStateFilter(state);
                          setRecPage(1);
                        }}
                        className={
                          recStateFilter === state
                            ? "min-h-11 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors motion-reduce:transition-none"
                            : "min-h-11 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                        }
                      >
                        {state}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setRecSort((prev) =>
                        prev === "updated_desc"
                          ? "updated_asc"
                          : prev === "updated_asc"
                            ? "title_asc"
                            : prev === "title_asc"
                              ? "vacancies_desc"
                              : "updated_desc"
                      )
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                  >
                    <ArrowUpDown className="size-3.5 text-primary" aria-hidden="true" />
                    <span>Sort: {recSort}</span>
                  </button>
                </div>
              </div>

              {/* List */}
              {pagedRecruitments.length === 0 ? (
                <div className="flex flex-col items-start gap-2 py-6">
                  <p className="text-sm text-muted-foreground">{t.noResults}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setRecSearch("");
                      setRecStateFilter("ALL");
                      setRecPage(1);
                    }}
                    className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-hover"
                  >
                    {t.clearFilters}
                  </button>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {pagedRecruitments.map((rec) => {
                    const unpublished = isUnpublished(rec);
                    const isDraftOpen = unpublishDraft?.id === rec.id;
                    const displayTitle =
                      lang === "gu" && rec.titleGu ? rec.titleGu : rec.title;

                    return (
                      <li
                        key={rec.id}
                        className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
                      >
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                          <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="primary-light">{rec.authority.code}</Badge>
                              <span className="text-xs font-medium tabular-nums text-muted-foreground">
                                {rec.adNumber}
                              </span>
                              <Badge variant={getVerificationBadgeVariant(rec.verificationState)}>
                                {rec.verificationState}
                              </Badge>
                              {unpublished && (
                                <Badge variant="destructive-light">UNPUBLISHED</Badge>
                              )}
                            </div>
                            <div className="text-sm font-semibold text-foreground">
                              {displayTitle}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span>{rec.department}</span>
                              {rec.vacancy && (
                                <span className="tabular-nums">
                                  Vacancies: {rec.vacancy.total}
                                </span>
                              )}
                              {rec.salary && <span>{rec.salary.displayLabel}</span>}
                              <span>Updated: {formatIsoDate(rec.updatedAt)}</span>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {rec.sourceUrl && (
                              <a
                                href={rec.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                              >
                                <span>Source</span>
                                <ExternalLink className="size-3" aria-hidden="true" />
                              </a>
                            )}

                            {rec.verificationState !== "VERIFIED" && (
                              <button
                                type="button"
                                disabled={busyKey === `verify:${rec.id}`}
                                onClick={() => void handleVerifyRecruitment(rec)}
                                className="min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50 motion-reduce:transition-none"
                              >
                                {t.verify}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setUnpublishDraft(
                                  isDraftOpen
                                    ? null
                                    : {
                                        id: rec.id,
                                        action: unpublished ? "republish" : "unpublish",
                                        reason: "",
                                      }
                                )
                              }
                              className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                            >
                              {unpublished ? t.republish : t.unpublish}
                            </button>
                          </div>
                        </div>

                        {/* Inline two-step confirmation for unpublish/republish */}
                        {isDraftOpen && unpublishDraft && (
                          <div className="flex flex-col gap-2 rounded-md border border-border bg-card p-3 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              value={unpublishDraft.reason}
                              onChange={(e) =>
                                setUnpublishDraft({
                                  ...unpublishDraft,
                                  reason: e.target.value,
                                })
                              }
                              placeholder={t.reasonPlaceholder}
                              aria-label="Moderation reason"
                              className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyKey === `unpublish:${rec.id}`}
                                onClick={() => void handleSubmitUnpublish()}
                                className="min-h-11 rounded-md bg-destructive px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-50 motion-reduce:transition-none"
                              >
                                {t.confirm}
                              </button>
                              <button
                                type="button"
                                onClick={() => setUnpublishDraft(null)}
                                className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-hover"
                              >
                                {t.cancel}
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Pagination */}
              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs tabular-nums text-muted-foreground">
                  Page {recPage} of {recTotalPages} ({filteredRecruitments.length} records)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={recPage <= 1}
                    onClick={() => setRecPage((p) => Math.max(1, p - 1))}
                    className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
                  >
                    {t.prev}
                  </button>
                  <button
                    type="button"
                    disabled={recPage >= recTotalPages}
                    onClick={() => setRecPage((p) => Math.min(recTotalPages, p + 1))}
                    className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
                  >
                    {t.next}
                  </button>
                </div>
              </div>
            </div>
          </FramePanel>
        </Frame>
      )}

      {/* Tab 3: Sources */}
      {activeTab === "sources" && (
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle>{t.sourcesTitle}</FrameTitle>
            <FrameDescription>{t.sourcesDesc}</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <div className="flex flex-col gap-4">
              <div className="relative max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={sourceSearch}
                  onChange={(e) => setSourceSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label="Search sources"
                  className="min-h-11 w-full rounded-md border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <ul className="flex flex-col gap-3">
                {filteredSources.map((source) => {
                  const isConfirming = confirmSyncCode === source.code;
                  return (
                    <li
                      key={source.code}
                      className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
                    >
                      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {source.code}
                            </span>
                            <span className="text-sm text-foreground">{source.name}</span>
                            <Badge variant={getStatusBadgeVariant(source.lastStatus)}>
                              {source.lastStatus}
                            </Badge>
                            {source.consecutiveFailures > 0 && (
                              <Badge variant="destructive-light">
                                Failures: {source.consecutiveFailures}
                              </Badge>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>{source.officialDomain}</span>
                            <span>•</span>
                            <span>Last success: {formatIsoDate(source.lastSuccessAt)}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <Badge variant={getPermissionBadgeVariant(source.automatedAccessPermission)}>
                              Auto Access: {source.automatedAccessPermission}
                            </Badge>
                            <Badge variant={getPermissionBadgeVariant(source.reproductionPermission)}>
                              Reproduction: {source.reproductionPermission}
                            </Badge>
                            <Badge variant={getPermissionBadgeVariant(source.pdfProcessingPermission)}>
                              PDF: {source.pdfProcessingPermission}
                            </Badge>
                          </div>

                          <p className="pt-1 text-xs text-muted-foreground">
                            {source.evidenceAndRestrictions}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-3">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={source.enabled}
                              disabled={busyKey === `toggle:${source.code}`}
                              aria-label={`Toggle ${source.code} ingestion`}
                              onCheckedChange={(checked) =>
                                void handleToggleSource(source, Boolean(checked))
                              }
                            />
                            <span className="text-xs font-medium text-foreground">
                              {source.enabled ? "Enabled" : "Disabled"}
                            </span>
                          </div>

                          {!isConfirming ? (
                            <button
                              type="button"
                              onClick={() => setConfirmSyncCode(source.code)}
                              className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                            >
                              {t.syncNow}
                            </button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyKey === `sync:${source.code}`}
                                onClick={() => void handleSyncSource(source.code)}
                                className="min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                              >
                                {t.confirmSync}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmSyncCode(null)}
                                className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                              >
                                {t.cancel}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </FramePanel>
        </Frame>
      )}

      {/* Tab 4: Reports (Verification Issues) */}
      {activeTab === "reports" && (
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle>{t.reportsTitle}</FrameTitle>
            <FrameDescription>{t.reportsDesc}</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative min-w-0 flex-1 sm:max-w-sm">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={issueSearch}
                    onChange={(e) => {
                      setIssueSearch(e.target.value);
                      setIssuePage(1);
                    }}
                    placeholder={t.searchPlaceholder}
                    aria-label="Search verification issues"
                    className="min-h-11 w-full rounded-md border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {(["open", "resolved", "all"] as const).map((filterVal) => (
                    <button
                      key={filterVal}
                      type="button"
                      aria-pressed={issueFilter === filterVal}
                      onClick={() => {
                        setIssueFilter(filterVal);
                        setIssuePage(1);
                      }}
                      className={
                        issueFilter === filterVal
                          ? "min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium capitalize text-primary-foreground"
                          : "min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium capitalize text-foreground hover:bg-hover"
                      }
                    >
                      {filterVal}
                    </button>
                  ))}
                </div>
              </div>

              {pagedIssues.length === 0 ? (
                <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                  <FileWarning className="size-4" aria-hidden="true" />
                  <span>{t.noResults}</span>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {pagedIssues.map((issue) => {
                    const isConfirming = confirmIssueId === issue.id;
                    return (
                      <li
                        key={issue.id}
                        className="flex flex-col gap-2 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary-light">{issue.authorityCode}</Badge>
                            <Badge
                              variant={
                                issue.severity === "error" || issue.severity === "critical"
                                  ? "destructive-light"
                                  : "warning-light"
                              }
                            >
                              {issue.severity}
                            </Badge>
                            <Badge variant={issue.resolved ? "success-light" : "info-light"}>
                              {issue.resolved ? "Resolved" : "Open"}
                            </Badge>
                            <span className="text-xs font-medium text-muted-foreground">
                              Field: {issue.field}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-foreground">
                            {issue.recruitmentTitle}
                          </span>
                          <p className="text-xs text-muted-foreground">{issue.message}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {!isConfirming ? (
                            <button
                              type="button"
                              onClick={() => setConfirmIssueId(issue.id)}
                              className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-hover"
                            >
                              {issue.resolved ? t.reopen : t.resolve}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={busyKey === `issue:${issue.id}`}
                                onClick={() => void handleToggleIssue(issue)}
                                className="min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                              >
                                {issue.resolved ? t.confirmReopen : t.confirmResolve}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmIssueId(null)}
                                className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                              >
                                {t.cancel}
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs tabular-nums text-muted-foreground">
                  Page {issuePage} of {issueTotalPages} ({filteredIssues.length} issues)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={issuePage <= 1}
                    onClick={() => setIssuePage((p) => Math.max(1, p - 1))}
                    className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
                  >
                    {t.prev}
                  </button>
                  <button
                    type="button"
                    disabled={issuePage >= issueTotalPages}
                    onClick={() => setIssuePage((p) => Math.min(issueTotalPages, p + 1))}
                    className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
                  >
                    {t.next}
                  </button>
                </div>
              </div>
            </div>
          </FramePanel>
        </Frame>
      )}

      {/* Tab 5: Notifications */}
      {activeTab === "notifications" && (
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle>{t.notificationsTitle}</FrameTitle>
            <FrameDescription>{t.notificationsDesc}</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.activeSubscribers}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-primary">
                    {snapshot.notificationSummary.activeSubscriptionCount}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.queuePending}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {snapshot.notificationSummary.pending}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.queueSent}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {snapshot.notificationSummary.sent}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.queueFailed}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {snapshot.notificationSummary.failed}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.queueSuppressed}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {snapshot.notificationSummary.suppressed}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <Bell className="size-4 text-primary" aria-hidden="true" />
                {confirmNotifAction ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {confirmNotifAction === "dispatch"
                        ? "Dispatch pending notifications now?"
                        : "Re-queue failed notifications for retry?"}
                    </span>
                    <button
                      type="button"
                      disabled={busyKey === `notif:${confirmNotifAction}`}
                      onClick={() => void handleNotificationAction(confirmNotifAction)}
                      className="min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                    >
                      {t.confirmAction}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmNotifAction(null)}
                      className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      {t.cancel}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmNotifAction("dispatch")}
                      className="min-h-11 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
                    >
                      {t.dispatchPending}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmNotifAction("retry_failed")}
                      className="min-h-11 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-hover"
                    >
                      {t.retryFailed}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </FramePanel>
        </Frame>
      )}

      <footer className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Database className="size-3.5" aria-hidden="true" />
          <span>
            {t.lastUpdated}: {formatIsoDate(snapshot.generatedAt)}
          </span>
        </div>
      </footer>
    </div>
  );
}
