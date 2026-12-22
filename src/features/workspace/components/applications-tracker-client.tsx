"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  BellOff,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  History,
  Info,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export const APPLICATION_STAGES = [
  {
    value: "interested",
    en: "Planning to Apply",
    gu: "અરજી કરવાનું આયોજન",
    badgeVariant: "outline" as BadgeProps["variant"],
  },
  {
    value: "applied",
    en: "Applied",
    gu: "અરજી કરેલ",
    badgeVariant: "primary-light" as BadgeProps["variant"],
  },
  {
    value: "admit_card_available",
    en: "Call Letter Released",
    gu: "કોલ લેટર જાહેર",
    badgeVariant: "info-light" as BadgeProps["variant"],
  },
  {
    value: "exam_upcoming",
    en: "Exam Scheduled",
    gu: "પરીક્ષા નિર્ધારિત",
    badgeVariant: "warning-light" as BadgeProps["variant"],
  },
  {
    value: "exam_completed",
    en: "Exam Completed",
    gu: "પરીક્ષા પૂર્ણ",
    badgeVariant: "secondary" as BadgeProps["variant"],
  },
  {
    value: "awaiting_result",
    en: "Result Declared",
    gu: "પરિણામ જાહેર",
    badgeVariant: "info-light" as BadgeProps["variant"],
  },
  {
    value: "selected",
    en: "Selected",
    gu: "પસંદગી પામેલ",
    badgeVariant: "success-light" as BadgeProps["variant"],
  },
  {
    value: "not_selected",
    en: "Not Selected",
    gu: "પસંદગી ન પામેલ",
    badgeVariant: "destructive-light" as BadgeProps["variant"],
  },
] as const;

export type ApplicationStageValue = (typeof APPLICATION_STAGES)[number]["value"];

export interface ApplicationHistoryItem {
  id: string;
  stage: string;
  dateIso: string;
  note: string;
  createdAtIso: string;
}

export interface TrackedApplicationItem {
  id: string;
  recruitmentId: string;
  stage: string;
  appliedDateIso: string | null;
  notes: string;
  updatedAtIso: string;
  recruitment: {
    id: string;
    slug: string;
    title: string;
    titleGu: string | null;
    adNumber: string;
    authorityCode: string;
    authorityName: string;
    sourceUrl: string;
  };
  history: ApplicationHistoryItem[];
}

export interface AvailableRecruitmentOption {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  adNumber: string;
  authorityShort: string;
  sourceUrl: string;
  applicationDeadlineIso: string | null;
}

interface ApplicationsTrackerClientProps {
  initialApplications: TrackedApplicationItem[];
  initialTrackedExamIds: string[];
  availableRecruitments: AvailableRecruitmentOption[];
}

type UiLang = "en" | "gu";

function getStageMeta(stage: string) {
  return (
    APPLICATION_STAGES.find((s) => s.value === stage) ?? {
      value: "interested" as const,
      en: "Planning to Apply",
      gu: "અરજી કરવાનું આયોજન",
      badgeVariant: "outline" as BadgeProps["variant"],
    }
  );
}

function formatIsoDate(iso: string | null): string {
  if (!iso) return "";
  const parsed = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function ApplicationsTrackerClient({
  initialApplications,
  initialTrackedExamIds,
  availableRecruitments,
}: ApplicationsTrackerClientProps) {
  const router = useRouter();
  const [lang, setLang] = React.useState<UiLang>("en");
  const [applications, setApplications] =
    React.useState<TrackedApplicationItem[]>(initialApplications);
  const [trackedExamIds, setTrackedExamIds] = React.useState<Set<string>>(
    () => new Set(initialTrackedExamIds)
  );
  const [stageFilter, setStageFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showAddPanel, setShowAddPanel] = React.useState(
    initialApplications.length === 0
  );

  // Add form state
  const [recruitmentSearch, setRecruitmentSearch] = React.useState("");
  const [selectedRecruitmentId, setSelectedRecruitmentId] = React.useState("");
  const [newStage, setNewStage] =
    React.useState<ApplicationStageValue>("interested");
  const [newAppliedDate, setNewAppliedDate] = React.useState("");
  const [newNotes, setNewNotes] = React.useState("");
  const [adding, setAdding] = React.useState(false);

  // Feedback banner
  const [feedback, setFeedback] = React.useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const trackedAppRecruitmentIds = React.useMemo(
    () => new Set(applications.map((a) => a.recruitmentId)),
    [applications]
  );

  const addableRecruitments = React.useMemo(() => {
    const q = recruitmentSearch.trim().toLowerCase();
    return availableRecruitments
      .filter((r) => !trackedAppRecruitmentIds.has(r.id))
      .filter((r) => {
        if (!q) return true;
        return (
          r.title.toLowerCase().includes(q) ||
          r.titleGu.toLowerCase().includes(q) ||
          r.adNumber.toLowerCase().includes(q) ||
          r.authorityShort.toLowerCase().includes(q)
        );
      });
  }, [availableRecruitments, trackedAppRecruitmentIds, recruitmentSearch]);

  const effectiveSelectedRecruitmentId = React.useMemo(
    () =>
      addableRecruitments.some((r) => r.id === selectedRecruitmentId)
        ? selectedRecruitmentId
        : "",
    [addableRecruitments, selectedRecruitmentId]
  );

  const filteredApplications = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (stageFilter !== "all" && app.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        app.recruitment.title.toLowerCase().includes(q) ||
        (app.recruitment.titleGu ?? "").toLowerCase().includes(q) ||
        app.recruitment.adNumber.toLowerCase().includes(q) ||
        app.recruitment.authorityCode.toLowerCase().includes(q) ||
        app.notes.toLowerCase().includes(q)
      );
    });
  }, [applications, stageFilter, searchQuery]);

  const stats = React.useMemo(() => {
    const total = applications.length;
    const appliedOrLater = applications.filter(
      (a) => a.stage !== "interested"
    ).length;
    const upcomingOrAdmit = applications.filter(
      (a) =>
        a.stage === "admit_card_available" || a.stage === "exam_upcoming"
    ).length;
    const reminders = applications.filter((a) =>
      trackedExamIds.has(a.recruitmentId)
    ).length;
    return { total, appliedOrLater, upcomingOrAdmit, reminders };
  }, [applications, trackedExamIds]);

  const t = (en: string, gu: string) => (lang === "gu" ? gu : en);

  async function handleAddApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveSelectedRecruitmentId) {
      setFeedback({
        kind: "error",
        message: t(
          "Please select a recruitment to add.",
          "ઉમેરવા માટે કૃપા કરીને ભરતી પસંદ કરો."
        ),
      });
      return;
    }

    const picked = availableRecruitments.find(
      (r) => r.id === effectiveSelectedRecruitmentId
    );
    if (!picked) return;

    setAdding(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/workspace/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitmentId: picked.id,
          stage: newStage,
          appliedDateIso: newAppliedDate.trim() || null,
          notes: newNotes.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        application?: {
          id: string;
          recruitmentId: string;
          stage: string;
          appliedDateIso: string | null;
          notes: string;
          updatedAt: string;
        };
      };

      if (!res.ok || !data.application) {
        throw new Error(
          data.error ||
            t(
              "Failed to add application record.",
              "અરજી રેકોર્ડ ઉમેરવામાં નિષ્ફળ."
            )
        );
      }

      const nowIso = new Date().toISOString();
      const created: TrackedApplicationItem = {
        id: data.application.id,
        recruitmentId: picked.id,
        stage: data.application.stage,
        appliedDateIso: data.application.appliedDateIso,
        notes: data.application.notes,
        updatedAtIso: data.application.updatedAt || nowIso,
        recruitment: {
          id: picked.id,
          slug: picked.slug,
          title: picked.title,
          titleGu: picked.titleGu,
          adNumber: picked.adNumber,
          authorityCode: picked.authorityShort,
          authorityName: picked.authorityShort,
          sourceUrl: picked.sourceUrl,
        },
        history: [
          {
            id: `local-${nowIso}`,
            stage: data.application.stage,
            dateIso: nowIso.slice(0, 10),
            note: "Created application record",
            createdAtIso: nowIso,
          },
        ],
      };

      setApplications((prev) => [created, ...prev]);
      setSelectedRecruitmentId("");
      setNewStage("interested");
      setNewAppliedDate("");
      setNewNotes("");
      setRecruitmentSearch("");
      setShowAddPanel(false);
      setFeedback({
        kind: "success",
        message: t(
          "Added recruitment to your personal tracker.",
          "તમારા વ્યક્તિગત ટ્રેકરમાં ભરતી ઉમેરાઈ."
        ),
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        message: (err as Error).message,
      });
    } finally {
      setAdding(false);
    }
  }

  async function handleSaveApplication(
    appId: string,
    recruitmentId: string,
    stage: string,
    appliedDateIso: string | null,
    notes: string
  ) {
    setFeedback(null);
    const res = await fetch("/api/workspace/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recruitmentId,
        stage,
        appliedDateIso: appliedDateIso || null,
        notes,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      application?: {
        stage: string;
        appliedDateIso: string | null;
        notes: string;
        updatedAt: string;
      };
    };

    if (!res.ok || !data.application) {
      const msg =
        data.error ||
        t(
          "Failed to update application.",
          "અરજી અપડેટ કરવામાં નિષ્ફળ."
        );
      setFeedback({ kind: "error", message: msg });
      throw new Error(msg);
    }

    const nowIso = new Date().toISOString();
    setApplications((prev) =>
      prev.map((item) => {
        if (item.id !== appId) return item;
        return {
          ...item,
          stage: data.application!.stage,
          appliedDateIso: data.application!.appliedDateIso,
          notes: data.application!.notes,
          updatedAtIso: data.application!.updatedAt || nowIso,
          history: [
            {
              id: `local-${nowIso}`,
              stage: data.application!.stage,
              dateIso: nowIso.slice(0, 10),
              note: `Updated stage to ${data.application!.stage}`,
              createdAtIso: nowIso,
            },
            ...item.history,
          ],
        };
      })
    );
    setFeedback({
      kind: "success",
      message: t("Application updated.", "અરજી અપડેટ થઈ."),
    });
  }

  async function handleToggleReminder(recruitmentId: string) {
    setFeedback(null);
    const res = await fetch("/api/workspace/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceType: "tracked_exam",
        resourceId: recruitmentId,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      saved?: boolean;
      error?: string;
    };

    if (!res.ok || typeof data.saved !== "boolean") {
      const msg =
        data.error ||
        t(
          "Failed to update exam reminder.",
          "પરીક્ષા રિમાઇન્ડર અપડેટ કરવામાં નિષ્ફળ."
        );
      setFeedback({ kind: "error", message: msg });
      throw new Error(msg);
    }

    setTrackedExamIds((prev) => {
      const next = new Set(prev);
      if (data.saved) next.add(recruitmentId);
      else next.delete(recruitmentId);
      return next;
    });
    setFeedback({
      kind: "success",
      message: data.saved
        ? t("Exam reminder enabled.", "પરીક્ષા રિમાઇન્ડર ચાલુ થયું.")
        : t("Exam reminder turned off.", "પરીક્ષા રિમાઇન્ડર બંધ થયું."),
    });
  }

  async function handleDeleteApplication(appId: string) {
    setFeedback(null);
    const res = await fetch(
      `/api/workspace/applications?id=${encodeURIComponent(appId)}`,
      { method: "DELETE" }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };

    if (!res.ok) {
      const msg =
        data.error ||
        t("Failed to remove application.", "અરજી દૂર કરવામાં નિષ્ફળ.");
      setFeedback({ kind: "error", message: msg });
      throw new Error(msg);
    }

    setApplications((prev) => prev.filter((item) => item.id !== appId));
    setFeedback({
      kind: "success",
      message: t(
        "Application removed from your tracker.",
        "તમારા ટ્રેકરમાંથી અરજી દૂર કરવામાં આવી."
      ),
    });
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="type-page-heading text-foreground">
            {t("My Applications", "મારી અરજીઓ")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(
              "Track your personal application stages, exam dates, reminders, and private notes.",
              "તમારા વ્યક્તિગત અરજીના તબક્કા, પરીક્ષાની તારીખો, રિમાઇન્ડર્સ અને ખાનગી નોંધો ટ્રૅક કરો."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t("Language", "ભાષા")}
            className="inline-flex items-center rounded-md border border-border bg-card p-0.5"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`min-h-11 rounded-sm px-3 text-xs font-medium transition-colors motion-reduce:transition-none ${
                lang === "en"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-hover"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("gu")}
              aria-pressed={lang === "gu"}
              className={`min-h-11 rounded-sm px-3 text-xs font-medium transition-colors motion-reduce:transition-none ${
                lang === "gu"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-hover"
              }`}
            >
              ગુજ
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddPanel((v) => !v)}
            aria-expanded={showAddPanel}
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active motion-reduce:transition-none"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("Add Recruitment", "ભરતી ઉમેરો")}</span>
          </button>
        </div>
      </header>

      {/* Mandatory Personal Tracker Notice */}
      <Alert variant="info">
        <Info className="size-4" aria-hidden="true" />
        <AlertTitle>
          {t("Personal Tracker Notice", "વ્યક્તિગત ટ્રેકર સૂચના")}
        </AlertTitle>
        <AlertDescription>
          <p className="text-foreground">
            Personal tracker only — applications are never submitted to
            government portals through ExamAhead.
          </p>
          <p className="text-xs text-muted-foreground">
            ફક્ત વ્યક્તિગત ટ્રેકર — ExamAhead દ્વારા સરકારી પોર્ટલ પર ક્યારેય
            અરજી સબમિટ કરવામાં આવતી નથી.
          </p>
        </AlertDescription>
      </Alert>

      {/* Action Feedback */}
      {feedback && (
        <Alert
          variant={feedback.kind === "error" ? "destructive" : "success"}
          role="status"
          aria-live="polite"
        >
          {feedback.kind === "error" ? (
            <AlertCircle className="size-4" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-4" aria-hidden="true" />
          )}
          <AlertTitle>{feedback.message}</AlertTitle>
        </Alert>
      )}

      {/* Summary KPI Frame */}
      <Frame>
        <FrameHeader>
          <FrameTitle>
            {t("Tracker Summary", "ટ્રેકર સારાંશ")}
          </FrameTitle>
          <FrameDescription>
            {t(
              "Overview of your tracked Gujarat government recruitments.",
              "તમારી ટ્રૅક કરેલી ગુજરાત સરકારી ભરતીઓની ઝાંખી."
            )}
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <div className="grid grid-cols-1 gap-3 min-[300px]:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-0.5 border-b border-border pb-3 min-[300px]:border-b-0 min-[300px]:pb-0">
              <span className="text-xs text-muted-foreground">
                {t("Total Tracked", "કુલ ટ્રૅક કરેલ")}
              </span>
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {stats.total}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-b border-border pb-3 lg:border-b-0 lg:pb-0">
              <span className="text-xs text-muted-foreground">
                {t("Applied & Active", "અરજી કરેલ")}
              </span>
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {stats.appliedOrLater}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-b border-border pb-3 min-[300px]:border-b-0 min-[300px]:pb-0">
              <span className="text-xs text-muted-foreground">
                {t("Upcoming / Call Letter", "આગામી / કોલ લેટર")}
              </span>
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {stats.upcomingOrAdmit}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t("Exam Reminders", "પરીક્ષા રિમાઇન્ડર્સ")}
              </span>
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {stats.reminders}
              </span>
            </div>
          </div>
        </FramePanel>
      </Frame>

      {/* Add Recruitment Panel */}
      {showAddPanel && (
        <Frame>
          <FrameHeader>
            <FrameTitle>
              {t("Add Recruitment to Tracker", "ટ્રેકરમાં ભરતી ઉમેરો")}
            </FrameTitle>
            <FrameDescription>
              {t(
                "Choose an official recruitment and set your current personal stage.",
                "સત્તાવાર ભરતી પસંદ કરો અને તમારો હાલનો વ્યક્તિગત તબક્કો સેટ કરો."
              )}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <form onSubmit={handleAddApplication} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="add-recruitment-search"
                  className="text-sm font-medium text-foreground"
                >
                  {t("Search available recruitments", "ઉપલબ્ધ ભરતી શોધો")}
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="add-recruitment-search"
                    type="search"
                    value={recruitmentSearch}
                    onChange={(e) => setRecruitmentSearch(e.target.value)}
                    placeholder={t(
                      "Filter by title, ad number, or board (GPSC, GSSSB...)",
                      "શીર્ષક, જાહેરાત ક્રમાંક અથવા બોર્ડ દ્વારા શોધો..."
                    )}
                    className="min-h-11 w-full rounded-md border border-input bg-card py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-foreground">
                  {t("Select recruitment", "ભરતી પસંદ કરો")} (
                  {addableRecruitments.length})
                </span>
                {addableRecruitments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "No matching untracked recruitments found.",
                      "કોઈ મેળ ખાતી અનટ્રૅક ભરતી મળી નથી."
                    )}
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label={t("Available recruitments", "ઉપલબ્ધ ભરતીઓ")}
                    className="flex max-h-60 flex-col gap-2 overflow-y-auto rounded-md border border-border bg-background p-2"
                  >
                    {addableRecruitments.slice(0, 20).map((item) => {
                      const isSelected = effectiveSelectedRecruitmentId === item.id;
                      const displayTitle =
                        lang === "gu" && item.titleGu
                          ? item.titleGu
                          : item.title;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setSelectedRecruitmentId(item.id)}
                          className={`flex min-h-11 w-full flex-col gap-1 rounded-md border px-3 py-2 text-left transition-colors motion-reduce:transition-none ${
                            isSelected
                              ? "border-primary bg-selected text-selected-foreground"
                              : "border-border bg-card text-foreground hover:bg-hover"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">
                              {item.authorityShort}
                            </Badge>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {item.adNumber}
                            </span>
                          </div>
                          <span className="text-sm font-medium break-words">
                            {displayTitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-foreground">
                  {t("Initial Stage", "પ્રારંભિક તબક્કો")}
                </span>
                <div className="flex flex-wrap gap-2">
                  {APPLICATION_STAGES.map((st) => {
                    const active = newStage === st.value;
                    return (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setNewStage(st.value)}
                        aria-pressed={active}
                        className={`min-h-11 rounded-md border px-3 py-2 text-xs font-medium transition-colors motion-reduce:transition-none ${
                          active
                            ? "border-primary bg-selected text-selected-foreground"
                            : "border-border bg-card text-foreground hover:bg-hover"
                        }`}
                      >
                        {t(st.en, st.gu)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-applied-date"
                    className="text-sm font-medium text-foreground"
                  >
                    {t(
                      "Applied Date (Optional)",
                      "અરજી તારીખ (વૈકલ્પિક)"
                    )}
                  </label>
                  <input
                    id="new-applied-date"
                    type="date"
                    value={newAppliedDate}
                    onChange={(e) => setNewAppliedDate(e.target.value)}
                    className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-notes"
                    className="text-sm font-medium text-foreground"
                  >
                    {t("Private Notes (Optional)", "ખાનગી નોંધો (વૈકલ્પિક)")}
                  </label>
                  <input
                    id="new-notes"
                    type="text"
                    maxLength={1000}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder={t(
                      "Confirmation no., fee receipt, center...",
                      "કન્ફર્મેશન નં., ફી રસીદ, કેન્દ્ર..."
                    )}
                    className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPanel(false)}
                  className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                >
                  {t("Cancel", "રદ કરો")}
                </button>
                <button
                  type="submit"
                  disabled={adding || !effectiveSelectedRecruitmentId}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
                >
                  {adding && (
                    <LoaderCircle
                      className="size-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {adding
                      ? t("Saving...", "સાચવી રહ્યું છે...")
                      : t("Save to Tracker", "ટ્રેકરમાં સાચવો")}
                  </span>
                </button>
              </div>
            </form>
          </FramePanel>
        </Frame>
      )}

      {/* Filter & Search Toolbar Frame */}
      <Frame>
        <FrameHeader>
          <FrameTitle>{t("Filter Applications", "અરજીઓ ફિલ્ટર કરો")}</FrameTitle>
          <FrameDescription>
            {t(
              "Filter by personal stage or search your tracked applications.",
              "વ્યક્તિગત તબક્કા દ્વારા ફિલ્ટર કરો અથવા તમારી ટ્રૅક કરેલી અરજીઓ શોધો."
            )}
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={t("Search tracked applications", "ટ્રૅક કરેલી અરજીઓ શોધો")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                "Search by exam title, ad number, board, or notes...",
                "પરીક્ષાનું નામ, જાહેરાત નં., બોર્ડ અથવા નોંધ દ્વારા શોધો..."
              )}
              className="min-h-11 w-full rounded-md border border-input bg-card py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div
            role="group"
            aria-label={t("Filter by stage", "તબક્કા દ્વારા ફિલ્ટર")}
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              onClick={() => setStageFilter("all")}
              aria-pressed={stageFilter === "all"}
              className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none ${
                stageFilter === "all"
                  ? "border-primary bg-selected text-selected-foreground"
                  : "border-border bg-card text-foreground hover:bg-hover"
              }`}
            >
              {t("All", "બધા")} ({applications.length})
            </button>
            {APPLICATION_STAGES.map((st) => {
              const count = applications.filter(
                (a) => a.stage === st.value
              ).length;
              const active = stageFilter === st.value;
              return (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => setStageFilter(st.value)}
                  aria-pressed={active}
                  className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none ${
                    active
                      ? "border-primary bg-selected text-selected-foreground"
                      : "border-border bg-card text-foreground hover:bg-hover"
                  }`}
                >
                  {t(st.en, st.gu)} ({count})
                </button>
              );
            })}
          </div>
        </FramePanel>
      </Frame>

      {/* Applications List or Empty State */}
      {filteredApplications.length === 0 ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>
              {applications.length === 0
                ? t("No tracked applications yet", "હજી કોઈ અરજી ટ્રૅક કરેલ નથી")
                : t(
                    "No matching applications",
                    "મેળ ખાતી કોઈ અરજી મળી નથી"
                  )}
            </FrameTitle>
            <FrameDescription>
              {applications.length === 0
                ? t(
                    "Add a Gujarat government recruitment to track your application stage, exam date, and private notes.",
                    "તમારા અરજીના તબક્કા, પરીક્ષાની તારીખ અને ખાનગી નોંધો ટ્રૅક કરવા માટે ગુજરાત સરકારી ભરતી ઉમેરો."
                  )
                : t(
                    "Try clearing your search or switching the stage filter.",
                    "તમારી શોધ સાફ કરવાનો અથવા તબક્કા ફિલ્ટર બદલવાનો પ્રયાસ કરો."
                  )}
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-wrap items-center gap-3">
            {applications.length === 0 ? (
              <button
                type="button"
                onClick={() => setShowAddPanel(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover motion-reduce:transition-none"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("Add Your First Recruitment", "તમારી પ્રથમ ભરતી ઉમેરો")}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStageFilter("all");
                  setSearchQuery("");
                }}
                className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
              >
                {t("Reset Filters", "ફિલ્ટર્સ રીસેટ કરો")}
              </button>
            )}
            <Link
              href="/jobs"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
            >
              <BookmarkCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>{t("Browse Jobs", "ભરતીઓ જુઓ")}</span>
            </Link>
          </FramePanel>
        </Frame>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredApplications.map((app) => (
            <ApplicationRecordFrame
              key={app.id}
              app={app}
              lang={lang}
              isReminderOn={trackedExamIds.has(app.recruitmentId)}
              onSave={handleSaveApplication}
              onToggleReminder={handleToggleReminder}
              onDelete={handleDeleteApplication}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ApplicationRecordFrameProps {
  app: TrackedApplicationItem;
  lang: UiLang;
  isReminderOn: boolean;
  onSave: (
    appId: string,
    recruitmentId: string,
    stage: string,
    appliedDateIso: string | null,
    notes: string
  ) => Promise<void>;
  onToggleReminder: (recruitmentId: string) => Promise<void>;
  onDelete: (appId: string) => Promise<void>;
}

function ApplicationRecordFrame({
  app,
  lang,
  isReminderOn,
  onSave,
  onToggleReminder,
  onDelete,
}: ApplicationRecordFrameProps) {
  const [stage, setStage] = React.useState(app.stage);
  const [appliedDateIso, setAppliedDateIso] = React.useState(
    app.appliedDateIso ?? ""
  );
  const [notes, setNotes] = React.useState(app.notes);
  const [saving, setSaving] = React.useState(false);
  const [togglingReminder, setTogglingReminder] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [showHistory, setShowHistory] = React.useState(false);

  const t = (en: string, gu: string) => (lang === "gu" ? gu : en);
  const stageMeta = getStageMeta(stage);
  const displayTitle =
    lang === "gu" && app.recruitment.titleGu
      ? app.recruitment.titleGu
      : app.recruitment.title;

  const isDirty =
    stage !== app.stage ||
    (appliedDateIso || "") !== (app.appliedDateIso ?? "") ||
    notes !== app.notes;

  async function handleStageSelect(nextStage: string) {
    setStage(nextStage);
    setSaving(true);
    try {
      await onSave(
        app.id,
        app.recruitmentId,
        nextStage,
        appliedDateIso.trim() || null,
        notes
      );
    } catch {
      setStage(app.stage);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        app.id,
        app.recruitmentId,
        stage,
        appliedDateIso.trim() || null,
        notes
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReminderClick() {
    setTogglingReminder(true);
    try {
      await onToggleReminder(app.recruitmentId);
    } finally {
      setTogglingReminder(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(app.id);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <Frame>
      <FrameHeader className="gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{app.recruitment.authorityCode}</Badge>
            <Badge variant={stageMeta.badgeVariant}>
              {t(stageMeta.en, stageMeta.gu)}
            </Badge>
            <span className="text-xs text-muted-foreground tabular-nums">
              {app.recruitment.adNumber}
            </span>
          </div>
          <FrameTitle className="break-words">
            <Link
              href={`/jobs/${app.recruitment.slug}`}
              className="text-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              {displayTitle}
            </Link>
          </FrameTitle>
          <FrameDescription>
            {t("Updated", "અપડેટ")}: {formatIsoDate(app.updatedAtIso)}
          </FrameDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReminderClick}
            disabled={togglingReminder}
            aria-pressed={isReminderOn}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors disabled:opacity-50 motion-reduce:transition-none ${
              isReminderOn
                ? "border-primary/30 bg-selected text-selected-foreground"
                : "border-border bg-card text-foreground hover:bg-hover"
            }`}
          >
            {togglingReminder ? (
              <LoaderCircle
                className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : isReminderOn ? (
              <Bell className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <BellOff className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isReminderOn
                ? t("Reminder On", "રિમાઇન્ડર ચાલુ")
                : t("Remind Me", "રિમાઇન્ડર મૂકો")}
            </span>
          </button>

          {app.recruitment.sourceUrl && (
            <a
              href={app.recruitment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
            >
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{t("Official Portal", "સત્તાવાર પોર્ટલ")}</span>
            </a>
          )}
        </div>
      </FrameHeader>

      <FramePanel className="flex flex-col gap-4">
        {/* Stage Selector */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t("Application Stage", "અરજીનો તબક્કો")}
          </span>
          <div
            role="group"
            aria-label={t("Update application stage", "અરજીનો તબક્કો અપડેટ કરો")}
            className="flex flex-wrap gap-2"
          >
            {APPLICATION_STAGES.map((st) => {
              const active = stage === st.value;
              return (
                <button
                  key={st.value}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleStageSelect(st.value)}
                  aria-pressed={active}
                  className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 motion-reduce:transition-none ${
                    active
                      ? "border-primary bg-selected text-selected-foreground"
                      : "border-border bg-card text-foreground hover:bg-hover"
                  }`}
                >
                  {t(st.en, st.gu)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Applied Date & Private Notes Form */}
        <form
          onSubmit={handleSaveDetails}
          className="grid grid-cols-1 gap-3 md:grid-cols-[200px_1fr]"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`applied-date-${app.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{t("Applied Date", "અરજી તારીખ")}</span>
            </label>
            <input
              id={`applied-date-${app.id}`}
              type="date"
              value={appliedDateIso}
              onChange={(e) => setAppliedDateIso(e.target.value)}
              className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`notes-${app.id}`}
              className="text-xs font-medium text-muted-foreground"
            >
              {t("Private Notes", "ખાનગી નોંધો")}
            </label>
            <textarea
              id={`notes-${app.id}`}
              rows={2}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(
                "Application number, fee receipt, exam center, or reminders...",
                "અરજી નંબર, ફી રસીદ, પરીક્ષા કેન્દ્ર અથવા નોંધો..."
              )}
              className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-expanded={showHistory}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
              >
                <History className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t("Stage History", "તબક્કાનો ઇતિહાસ")} ({app.history.length})
                </span>
                {showHistory ? (
                  <ChevronUp className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/10 motion-reduce:transition-none"
                >
                  <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{t("Remove", "દૂર કરો")}</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleConfirmDelete()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-destructive px-3 text-xs font-medium text-white transition-colors hover:opacity-90 disabled:opacity-50 motion-reduce:transition-none"
                  >
                    {deleting && (
                      <LoaderCircle
                        className="size-3.5 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    )}
                    <span>{t("Confirm Remove", "દૂર કરવાની ખાતરી કરો")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover motion-reduce:transition-none"
                  >
                    {t("Cancel", "રદ કરો")}
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || !isDirty}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              {saving && (
                <LoaderCircle
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              <span>
                {saving
                  ? t("Saving...", "સાચવી રહ્યું છે...")
                  : t("Save Changes", "ફેરફારો સાચવો")}
              </span>
            </button>
          </div>
        </form>

        {/* Stage History */}
        {showHistory && app.history.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <span className="text-xs font-medium text-muted-foreground">
              {t("Activity Timeline", "પ્રવૃત્તિ સમયરેખા")}
            </span>
            <ul className="flex flex-col gap-1.5">
              {app.history.map((entry) => {
                const entryMeta = getStageMeta(entry.stage);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={entryMeta.badgeVariant}>
                        {t(entryMeta.en, entryMeta.gu)}
                      </Badge>
                      <span className="text-muted-foreground">{entry.note}</span>
                    </div>
                    <span className="text-muted-foreground tabular-nums">
                      {formatIsoDate(entry.dateIso)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </FramePanel>
    </Frame>
  );
}
