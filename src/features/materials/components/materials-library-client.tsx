"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Flag,
  FolderUp,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Upload,
  X,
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
  fetchPublicMaterials,
  MaterialsApiClientError,
  requestMaterialDownload,
  submitMaterialReport,
} from "@/features/materials/api-client";
import {
  CATEGORY_LABELS,
  formatIstDateTime,
  formatMaterialBytes,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  REPORT_REASON_LABELS,
  type MaterialExamOption,
  type MaterialReportReasonDto,
} from "@/features/materials/i18n";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_LANGUAGES,
  MATERIAL_REPORT_REASONS,
} from "@/features/materials/schema";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
  PublicMaterialDto,
} from "@/features/materials/types";

export interface MaterialsLibraryFlags {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
}

export interface MaterialsLibraryClientProps {
  flags: MaterialsLibraryFlags;
  exams: MaterialExamOption[];
}

type Locale = "en" | "gu";

const COPY = {
  en: {
    title: "Community Study Materials",
    subtitle:
      "Reviewed PDF notes, syllabus guides, and solved papers shared anonymously by fellow aspirants.",
    shareAction: "Share Material",
    myUploadsAction: "My Uploads",
    disabledTitle: "Community materials are currently disabled",
    disabledDescription:
      "Access to community study materials is paused pending automated malware scanning and copyright/legal review. You can still review your upload status or prepare your next submission.",
    downloadsDisabledTitle: "Downloads are temporarily paused",
    downloadsDisabledDescription:
      "Browsing is available, but PDF downloads are currently disabled by site policy.",
    searchLabel: "Search materials",
    searchPlaceholder: "Search by title or topic...",
    clearSearch: "Clear search",
    examLabel: "Exam",
    allExams: "All exams",
    categoryLabel: "Category",
    allCategories: "All categories",
    languageLabel: "Language",
    allLanguages: "All languages",
    resetFilters: "Reset filters",
    loadingLabel: "Loading study materials...",
    retry: "Retry",
    emptyTitle: "No study materials found",
    emptyFilteredDescription:
      "Try clearing or adjusting your search and filter selections.",
    emptyUnfilteredDescription:
      "No approved community PDFs are available yet. Be the first to contribute.",
    anonymousAuthor: "Anonymous",
    sharedOn: "Shared",
    expiresOn: "Access until",
    detailsShow: "Details",
    detailsHide: "Hide details",
    descriptionHeading: "Description",
    noDescription: "No description provided by contributor.",
    examHeading: "Exam & Stage",
    sizeHeading: "File Size",
    authorHeading: "Contributor",
    downloadPdf: "Download PDF",
    downloading: "Preparing...",
    report: "Report",
    reportTitle: "Report this material",
    reportReasonLabel: "Reason",
    reportNoteLabel: "Additional details (optional)",
    reportNotePlaceholder: "Describe the copyright, PII, or quality issue...",
    reportSubmit: "Submit Report",
    reportSubmitting: "Submitting...",
    reportCancel: "Cancel",
    reportSuccess:
      "Report submitted. Our moderation team will review this document.",
    loadMore: "Load more",
    loadingMore: "Loading more...",
    resultsCount: (count: number) =>
      count === 1 ? "1 material shown" : `${count} materials shown`,
  },
  gu: {
    title: "સમુદાય અભ્યાસ સામગ્રી",
    subtitle:
      "અન્ય ઉમેદવારો દ્વારા અનામી રીતે શેર કરાયેલી સમીક્ષિત PDF નોટ્સ, અભ્યાસક્રમ માર્ગદર્શિકા અને ઉકેલાયેલા પેપર.",
    shareAction: "સામગ્રી શેર કરો",
    myUploadsAction: "મારા અપલોડ્સ",
    disabledTitle: "સમુદાય અભ્યાસ સામગ્રી હાલમાં બંધ છે",
    disabledDescription:
      "માલવેર સ્કેનિંગ અને કૉપિરાઇટ/કાનૂની સમીક્ષા પૂર્ણ ન થાય ત્યાં સુધી સમુદાય સામગ્રી હાલમાં થોભાવવામાં આવી છે. તમે તમારા અપલોડ્સની સ્થિતિ જોઈ શકો છો.",
    downloadsDisabledTitle: "ડાઉનલોડ હાલમાં થોભાવેલ છે",
    downloadsDisabledDescription:
      "સામગ્રી બ્રાઉઝ કરી શકાય છે, પરંતુ PDF ડાઉનલોડ હાલમાં નીતિ મુજબ બંધ છે.",
    searchLabel: "સામગ્રી શોધો",
    searchPlaceholder: "શીર્ષક અથવા વિષય દ્વારા શોધો...",
    clearSearch: "શોધ સાફ કરો",
    examLabel: "પરીક્ષા",
    allExams: "બધી પરીક્ષાઓ",
    categoryLabel: "શ્રેણી",
    allCategories: "બધી શ્રેણીઓ",
    languageLabel: "ભાષા",
    allLanguages: "બધી ભાષાઓ",
    resetFilters: "ફિલ્ટર રીસેટ કરો",
    loadingLabel: "અભ્યાસ સામગ્રી લોડ થઈ રહી છે...",
    retry: "ફરી પ્રયાસ કરો",
    emptyTitle: "કોઈ અભ્યાસ સામગ્રી મળી નથી",
    emptyFilteredDescription:
      "તમારી શોધ અથવા ફિલ્ટર પસંદગી બદલીને ફરી પ્રયાસ કરો.",
    emptyUnfilteredDescription:
      "હજુ સુધી કોઈ મંજૂર સમુદાય PDF ઉપલબ્ધ નથી. પ્રથમ યોગદાન આપો.",
    anonymousAuthor: "અનામી",
    sharedOn: "શેર કરેલ",
    expiresOn: "ઉપલબ્ધ તારીખ સુધી",
    detailsShow: "વિગતો",
    detailsHide: "વિગતો છુપાવો",
    descriptionHeading: "વર્ણન",
    noDescription: "યોગદાનકર્તા દ્વારા કોઈ વર્ણન આપવામાં આવ્યું નથી.",
    examHeading: "પરીક્ષા અને તબક્કો",
    sizeHeading: "ફાઇલ કદ",
    authorHeading: "યોગદાનકર્તા",
    downloadPdf: "PDF ડાઉનલોડ કરો",
    downloading: "તૈયાર થઈ રહ્યું છે...",
    report: "રિપોર્ટ",
    reportTitle: "આ સામગ્રીની જાણ કરો",
    reportReasonLabel: "કારણ",
    reportNoteLabel: "વધારાની વિગતો (વૈકલ્પિક)",
    reportNotePlaceholder: "કૉપિરાઇટ, અંગત માહિતી અથવા ગુણવત્તા સમસ્યા જણાવો...",
    reportSubmit: "રિપોર્ટ મોકલો",
    reportSubmitting: "મોકલી રહ્યા છીએ...",
    reportCancel: "રદ કરો",
    reportSuccess:
      "રિપોર્ટ મોકલાયો છે. અમારી સમીક્ષા ટીમ આ દસ્તાવેજની તપાસ કરશે.",
    loadMore: "વધુ લોડ કરો",
    loadingMore: "વધુ લોડ થઈ રહ્યું છે...",
    resultsCount: (count: number) => `${count} સામગ્રી દર્શાવેલ છે`,
  },
} as const;

export function MaterialsLibraryClient({
  flags,
  exams,
}: MaterialsLibraryClientProps) {
  const [locale, setLocale] = React.useState<Locale>("en");
  const t = COPY[locale];

  const [queryInput, setQueryInput] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [examId, setExamId] = React.useState("");
  const [category, setCategory] = React.useState<MaterialCategoryDto | "">("");
  const [language, setLanguage] = React.useState<MaterialLanguageDto | "">("");

  const [items, setItems] = React.useState<PublicMaterialDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(flags.enabled);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [errorCode, setErrorCode] = React.useState<string | null>(null);

  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);
  const [downloadError, setDownloadError] = React.useState<{
    id: string;
    code: string;
  } | null>(null);

  const [reportingId, setReportingId] = React.useState<string | null>(null);
  const [reportReason, setReportReason] =
    React.useState<MaterialReportReasonDto>("COPYRIGHT");
  const [reportNote, setReportNote] = React.useState("");
  const [isReporting, setIsReporting] = React.useState(false);
  const [reportErrorCode, setReportErrorCode] = React.useState<string | null>(
    null
  );
  const [reportedIds, setReportedIds] = React.useState<Record<string, true>>(
    {}
  );

  const requestSeqRef = React.useRef(0);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const loadMaterials = React.useCallback(
    async (cursor?: string | null) => {
      if (!flags.enabled) {
        setItems([]);
        setNextCursor(null);
        setIsLoading(false);
        setErrorCode(null);
        return;
      }

      const seq = ++requestSeqRef.current;
      if (cursor) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setErrorCode(null);
      }

      try {
        const res = await fetchPublicMaterials({
          examId: examId || undefined,
          category: category || undefined,
          language: language || undefined,
          q: debouncedQuery || undefined,
          cursor: cursor ?? undefined,
          limit: 20,
        });

        if (seq !== requestSeqRef.current) return;

        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
        setErrorCode(null);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        const code =
          err instanceof MaterialsApiClientError ? err.code : "REQUEST_FAILED";
        setErrorCode(code);
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [flags.enabled, examId, category, language, debouncedQuery]
  );

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      await Promise.resolve();
      if (!cancelled) {
        await loadMaterials(null);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [loadMaterials]);

  const hasActiveFilters = Boolean(
    queryInput.trim() || examId || category || language
  );

  const handleResetFilters = () => {
    setQueryInput("");
    setDebouncedQuery("");
    setExamId("");
    setCategory("");
    setLanguage("");
  };

  const handleDownload = async (materialId: string) => {
    if (!flags.enabled || !flags.downloadsEnabled) return;
    setDownloadingId(materialId);
    setDownloadError(null);
    try {
      const { url } = await requestMaterialDownload(materialId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "REQUEST_FAILED";
      setDownloadError({ id: materialId, code });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenReport = (materialId: string) => {
    if (reportingId === materialId) {
      setReportingId(null);
      setReportErrorCode(null);
      return;
    }
    setReportingId(materialId);
    setReportReason("COPYRIGHT");
    setReportNote("");
    setReportErrorCode(null);
  };

  const handleSubmitReport = async (
    event: React.FormEvent,
    materialId: string
  ) => {
    event.preventDefault();
    setIsReporting(true);
    setReportErrorCode(null);
    try {
      await submitMaterialReport(materialId, {
        reason: reportReason,
        note: reportNote.trim() ? reportNote.trim() : null,
      });
      setReportedIds((prev) => ({ ...prev, [materialId]: true }));
      setReportingId(null);
      setReportNote("");
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "REQUEST_FAILED";
      setReportErrorCode(code);
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6 px-3 py-6 sm:px-6">
      {/* Header & Language Toggle */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="size-5 shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-semibold tracking-tight text-foreground break-words sm:text-2xl">
              {t.title}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground break-words">
            {t.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Language toggle"
            className="inline-flex overflow-hidden rounded-lg border border-border bg-card"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`min-h-11 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                locale === "en"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("gu")}
              aria-pressed={locale === "gu"}
              className={`min-h-11 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                locale === "gu"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              ગુજરાતી
            </button>
          </div>

          <Link
            href="/preparation/materials/mine"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FolderUp className="size-4 shrink-0" aria-hidden="true" />
            <span>{t.myUploadsAction}</span>
          </Link>

          <Link
            href="/preparation/materials/upload"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Upload className="size-4 shrink-0" aria-hidden="true" />
            <span>{t.shareAction}</span>
          </Link>
        </div>
      </header>

      {/* Fail-closed Feature Flag Alert */}
      {!flags.enabled && (
        <Alert variant="warning">
          <ShieldAlert aria-hidden="true" />
          <AlertTitle>{t.disabledTitle}</AlertTitle>
          <AlertDescription>{t.disabledDescription}</AlertDescription>
        </Alert>
      )}

      {flags.enabled && !flags.downloadsEnabled && (
        <Alert variant="info">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{t.downloadsDisabledTitle}</AlertTitle>
          <AlertDescription>{t.downloadsDisabledDescription}</AlertDescription>
        </Alert>
      )}

      {/* Search & Filter Controls */}
      <Frame>
        <FramePanel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="materials-search"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.searchLabel}
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="materials-search"
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background pr-10 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                />
                {queryInput && (
                  <button
                    type="button"
                    onClick={() => setQueryInput("")}
                    aria-label={t.clearSearch}
                    className="absolute right-1 inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="materials-exam-filter"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.examLabel}
              </label>
              <select
                id="materials-exam-filter"
                value={examId}
                onChange={(e) => setExamId(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                <option value="">{t.allExams}</option>
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="materials-category-filter"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.categoryLabel}
              </label>
              <select
                id="materials-category-filter"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as MaterialCategoryDto | "")
                }
                className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                <option value="">{t.allCategories}</option>
                {MATERIAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat][locale]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="materials-language-filter"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.languageLabel}
              </label>
              <select
                id="materials-language-filter"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as MaterialLanguageDto | "")
                }
                className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                <option value="">{t.allLanguages}</option>
                {MATERIAL_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {LANGUAGE_LABELS[lang][locale]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">
              {t.resultsCount(items.length)}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.resetFilters}</span>
              </button>
            )}
          </div>
        </FramePanel>
      </Frame>

      {/* Error State */}
      {errorCode && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{mapMaterialApiError(errorCode, locale)}</AlertTitle>
          <AlertDescription>
            <button
              type="button"
              onClick={() => void loadMaterials(null)}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.retry}</span>
            </button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div
          aria-busy="true"
          aria-label={t.loadingLabel}
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {[0, 1, 2, 3].map((idx) => (
            <Frame key={idx}>
              <FramePanel>
                <div className="flex flex-col gap-3">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="flex gap-2">
                    <div className="h-5 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                    <div className="h-5 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  </div>
                  <div className="h-11 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </div>
              </FramePanel>
            </Frame>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !errorCode && items.length === 0 && (
        <Frame>
          <FramePanel>
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <FileText
                className="size-8 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-foreground">
                  {t.emptyTitle}
                </p>
                <p className="max-w-md text-sm text-muted-foreground break-words">
                  {hasActiveFilters
                    ? t.emptyFilteredDescription
                    : t.emptyUnfilteredDescription}
                </p>
              </div>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t.resetFilters}
                </button>
              ) : (
                <Link
                  href="/preparation/materials/upload"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Upload className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t.shareAction}</span>
                </Link>
              )}
            </div>
          </FramePanel>
        </Frame>
      )}

      {/* Materials Grid */}
      {!isLoading && items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            const isReportingThis = reportingId === item.id;
            const isDownloadingThis = downloadingId === item.id;
            const hasReported = Boolean(reportedIds[item.id]);
            const itemDownloadError =
              downloadError?.id === item.id ? downloadError.code : null;

            return (
              <Frame key={item.id}>
                <FrameHeader>
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <FrameTitle className="min-w-0 break-words">
                      {item.title}
                    </FrameTitle>
                    <Badge variant="primary-light">
                      {CATEGORY_LABELS[item.category][locale]}
                    </Badge>
                  </div>
                  <FrameDescription className="min-w-0 break-words">
                    {item.examTitle}
                    {item.stageName ? ` · ${item.stageName}` : ""}
                  </FrameDescription>
                </FrameHeader>

                <FramePanel>
                  <div className="flex min-w-0 flex-col gap-4">
                    {/* Metadata Badges & Anonymous Author */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        {LANGUAGE_LABELS[item.language][locale]}
                      </Badge>
                      <Badge variant="outline">
                        {formatMaterialBytes(item.byteSize)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {t.authorHeading}:{" "}
                        <span className="font-medium text-foreground">
                          {locale === "gu"
                            ? t.anonymousAuthor
                            : item.authorLabel}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t.sharedOn}:{" "}
                        {formatIstDateTime(item.sharedAtIso, locale)}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDownload(item.id)}
                        disabled={
                          !flags.enabled ||
                          !flags.downloadsEnabled ||
                          isDownloadingThis
                        }
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                      >
                        {isDownloadingThis ? (
                          <Loader2
                            className="size-4 shrink-0 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Download
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {isDownloadingThis ? t.downloading : t.downloadPdf}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item.id)
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isExpanded ? (
                          <ChevronUp
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {isExpanded ? t.detailsHide : t.detailsShow}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenReport(item.id)}
                        aria-expanded={isReportingThis}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Flag className="size-4 shrink-0" aria-hidden="true" />
                        <span>{t.report}</span>
                      </button>
                    </div>

                    {/* Download Error */}
                    {itemDownloadError && (
                      <Alert variant="destructive">
                        <AlertCircle aria-hidden="true" />
                        <AlertTitle>
                          {mapMaterialApiError(itemDownloadError, locale)}
                        </AlertTitle>
                      </Alert>
                    )}

                    {/* Report Confirmation */}
                    {hasReported && !isReportingThis && (
                      <Alert variant="success">
                        <CheckCircle2 aria-hidden="true" />
                        <AlertTitle>{t.reportSuccess}</AlertTitle>
                      </Alert>
                    )}

                    {/* Expanded Document Details */}
                    {isExpanded && (
                      <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3 text-sm">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-medium text-muted-foreground">
                            {t.descriptionHeading}
                          </span>
                          <p className="text-sm text-foreground break-words">
                            {item.description?.trim() || t.noDescription}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-2 border-t border-border pt-2 sm:grid-cols-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-muted-foreground">
                              {t.examHeading}
                            </span>
                            <span className="text-xs font-medium text-foreground break-words">
                              {item.examTitle}
                              {item.stageName ? ` (${item.stageName})` : ""}
                            </span>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-muted-foreground">
                              {t.sizeHeading}
                            </span>
                            <span className="text-xs font-medium text-foreground">
                              {formatMaterialBytes(item.byteSize)}
                            </span>
                          </div>
                          {item.accessExpiresAtIso && (
                            <div className="flex flex-col gap-0.5">
                              <span className="text-xs text-muted-foreground">
                                {t.expiresOn}
                              </span>
                              <span className="text-xs font-medium text-foreground">
                                {formatIstDateTime(
                                  item.accessExpiresAtIso,
                                  locale
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Inline Report Form */}
                    {isReportingThis && (
                      <form
                        onSubmit={(e) => void handleSubmitReport(e, item.id)}
                        className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-3"
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {t.reportTitle}
                        </p>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor={`report-reason-${item.id}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            {t.reportReasonLabel}
                          </label>
                          <select
                            id={`report-reason-${item.id}`}
                            value={reportReason}
                            onChange={(e) =>
                              setReportReason(
                                e.target.value as MaterialReportReasonDto
                              )
                            }
                            className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                          >
                            {MATERIAL_REPORT_REASONS.map((reason) => (
                              <option key={reason} value={reason}>
                                {REPORT_REASON_LABELS[reason][locale]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor={`report-note-${item.id}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            {t.reportNoteLabel}
                          </label>
                          <textarea
                            id={`report-note-${item.id}`}
                            rows={2}
                            maxLength={300}
                            value={reportNote}
                            onChange={(e) => setReportNote(e.target.value)}
                            placeholder={t.reportNotePlaceholder}
                            className="w-full rounded-lg border border-border bg-background p-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                          />
                        </div>

                        {reportErrorCode && (
                          <Alert variant="destructive">
                            <AlertCircle aria-hidden="true" />
                            <AlertTitle>
                              {mapMaterialApiError(reportErrorCode, locale)}
                            </AlertTitle>
                          </Alert>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={isReporting}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-destructive px-3.5 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                          >
                            {isReporting && (
                              <Loader2
                                className="size-4 shrink-0 animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isReporting ? t.reportSubmitting : t.reportSubmit}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setReportingId(null);
                              setReportErrorCode(null);
                            }}
                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-background px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {t.reportCancel}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </FramePanel>
              </Frame>
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {!isLoading && nextCursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadMaterials(nextCursor)}
            disabled={isLoadingMore}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {isLoadingMore && (
              <Loader2
                className="size-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{isLoadingMore ? t.loadingMore : t.loadMore}</span>
          </button>
        </div>
      )}
    </main>
  );
}
