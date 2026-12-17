"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Filter,
  FolderOpen,
  Search,
  Upload,
  X,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/state-panels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  fetchPublicMaterials,
  MaterialsApiClientError,
  requestMaterialDownload,
} from "@/features/materials/api-client";
import {
  AnonymousLibraryNote,
  MaterialListItem,
} from "@/features/materials/components/material-list-item";
import { MaterialReportDialog } from "@/features/materials/components/material-report-dialog";
import {
  CATEGORY_LABELS,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  type MaterialExamOption,
} from "@/features/materials/i18n";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_LANGUAGES,
} from "@/features/materials/schema";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
  PublicMaterialDto,
} from "@/features/materials/types";

export function MaterialsLibrary({
  enabled,
  uploadsEnabled,
  downloadsEnabled,
  exams,
}: {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
  exams: MaterialExamOption[];
}) {
  const { locale } = useDashboard();
  const gu = locale === "gu";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const examId = searchParams.get("examId") ?? "all";
  const stageId = searchParams.get("stageId") ?? "all";
  const rawCategory = searchParams.get("category") ?? "all";
  const category: MaterialCategoryDto | "all" = MATERIAL_CATEGORIES.includes(
    rawCategory as MaterialCategoryDto
  )
    ? (rawCategory as MaterialCategoryDto)
    : "all";
  const rawLanguage = searchParams.get("language") ?? "all";
  const language: MaterialLanguageDto | "all" = MATERIAL_LANGUAGES.includes(
    rawLanguage as MaterialLanguageDto
  )
    ? (rawLanguage as MaterialLanguageDto)
    : "all";
  const qParam = searchParams.get("q") ?? "";

  const [searchState, setSearchState] = React.useState({
    value: qParam,
    syncedFrom: qParam,
  });
  const searchDraft =
    searchState.syncedFrom === qParam ? searchState.value : qParam;

  const [items, setItems] = React.useState<PublicMaterialDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(enabled);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);
  const [reportTarget, setReportTarget] = React.useState<PublicMaterialDto | null>(
    null
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const selectedExam = React.useMemo(
    () => exams.find((e) => e.id === examId) ?? null,
    [exams, examId]
  );

  const updateUrlParams = React.useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (!v || v === "all") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const loadMaterials = React.useCallback(
    async (cursor?: string | null) => {
      if (!enabled) return;
      if (cursor) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchPublicMaterials({
          examId: examId !== "all" ? examId : undefined,
          stageId: stageId !== "all" ? stageId : undefined,
          category: category !== "all" ? category : undefined,
          language: language !== "all" ? language : undefined,
          q: qParam || undefined,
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
    [enabled, examId, stageId, category, language, qParam, locale]
  );

  React.useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchPublicMaterials({
      examId: examId !== "all" ? examId : undefined,
      stageId: stageId !== "all" ? stageId : undefined,
      category: category !== "all" ? category : undefined,
      language: language !== "all" ? language : undefined,
      q: qParam || undefined,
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
  }, [enabled, examId, stageId, category, language, qParam, locale]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams({ q: searchDraft.trim() || null });
  };

  const handleDownload = async (item: PublicMaterialDto) => {
    if (!downloadsEnabled || downloadingId) return;
    setActionError(null);
    setDownloadingId(item.id);
    try {
      const signed = await requestMaterialDownload(item.id);
      const link = document.createElement("a");
      link.href = signed.url;
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
      setActionError(mapMaterialApiError(code, locale));
    } finally {
      setDownloadingId(null);
    }
  };

  const activeFilterCount =
    (examId !== "all" ? 1 : 0) +
    (stageId !== "all" ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (language !== "all" ? 1 : 0);

  const filterControls = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select
        value={examId}
        onValueChange={(v) =>
          updateUrlParams({ examId: v ?? "all", stageId: null })
        }
      >
        <SelectTrigger className="w-full sm:w-52" aria-label={gu ? "પરીક્ષા" : "Exam"}>
          <SelectValue placeholder={gu ? "બધી પરીક્ષાઓ" : "All exams"}>
            {examId === "all"
              ? gu
                ? "બધી પરીક્ષાઓ"
                : "All exams"
              : (selectedExam?.title ?? examId)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {gu ? "બધી પરીક્ષાઓ" : "All exams"}
          </SelectItem>
          {exams.map((ex) => (
            <SelectItem key={ex.id} value={ex.id}>
              {ex.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedExam && selectedExam.stages.length > 0 ? (
        <Select
          value={stageId}
          onValueChange={(v) => updateUrlParams({ stageId: v ?? "all" })}
        >
          <SelectTrigger className="w-full sm:w-40" aria-label={gu ? "તબક્કો" : "Stage"}>
            <SelectValue placeholder={gu ? "બધા તબક્કા" : "All stages"}>
              {stageId === "all"
                ? gu
                  ? "બધા તબક્કા"
                  : "All stages"
                : (selectedExam.stages.find((s) => s.id === stageId)?.name ??
                  stageId)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {gu ? "બધા તબક્કા" : "All stages"}
            </SelectItem>
            {selectedExam.stages.map((st) => (
              <SelectItem key={st.id} value={st.id}>
                {st.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      <Select
        value={category}
        onValueChange={(v) => updateUrlParams({ category: v ?? "all" })}
      >
        <SelectTrigger className="w-full sm:w-40" aria-label={gu ? "પ્રકાર" : "Category"}>
          <SelectValue placeholder={gu ? "બધા પ્રકાર" : "All categories"}>
            {category === "all"
              ? gu
                ? "બધા પ્રકાર"
                : "All categories"
              : CATEGORY_LABELS[category][locale]}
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

      <Select
        value={language}
        onValueChange={(v) => updateUrlParams({ language: v ?? "all" })}
      >
        <SelectTrigger className="w-full sm:w-36" aria-label={gu ? "ભાષા" : "Language"}>
          <SelectValue placeholder={gu ? "બધી ભાષાઓ" : "All languages"}>
            {language === "all"
              ? gu
                ? "બધી ભાષાઓ"
                : "All languages"
              : LANGUAGE_LABELS[language][locale]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {gu ? "બધી ભાષાઓ" : "All languages"}
          </SelectItem>
          {MATERIAL_LANGUAGES.map((lang) => (
            <SelectItem key={lang} value={lang}>
              {LANGUAGE_LABELS[lang][locale]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {activeFilterCount > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="active:opacity-80 disabled:pointer-events-none disabled:opacity-50"
          onClick={() =>
            updateUrlParams({
              examId: null,
              stageId: null,
              category: null,
              language: null,
            })
          }
        >
          {gu ? "ફિલ્ટર સાફ કરો" : "Clear filters"}
        </Button>
      ) : null}
    </div>
  );

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={gu ? "અભ્યાસ સામગ્રી" : "Study Materials"}
        description={
          gu
            ? "વિદ્યાર્થીઓ દ્વારા અનામી રીતે શેર કરાયેલ અને સમીક્ષા કરાયેલ PDF નોટ્સ."
            : "Community-shared, anonymous, reviewed PDF notes aligned to Gujarat government exams."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/preparation/materials/mine"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <FolderOpen className="size-4" aria-hidden="true" />
              <span>{gu ? "મારા અપલોડ્સ" : "My uploads"}</span>
            </Link>
            {uploadsEnabled ? (
              <Link
                href={
                  examId !== "all"
                    ? `/preparation/materials/upload?examId=${encodeURIComponent(examId)}`
                    : "/preparation/materials/upload"
                }
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
              >
                <Upload className="size-4" aria-hidden="true" />
                <span>{gu ? "PDF શેર કરો" : "Share PDF"}</span>
              </Link>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled
                className="min-h-10 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9"
              >
                <Upload className="size-4" aria-hidden="true" />
                <span>{gu ? "PDF શેર કરો" : "Share PDF"}</span>
              </Button>
            )}
          </div>
        }
      />

      <AnonymousLibraryNote locale={locale} />

      {!enabled ? (
        <Alert>
          <AlertTitle>
            {gu
              ? "સમુદાય અભ્યાસ સામગ્રી હાલમાં બંધ છે"
              : "Community study materials are currently disabled"}
          </AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {gu
                ? "જ્યાં સુધી સુરક્ષા સ્કેનિંગ અને સ્ટોરેજ ચકાસણી પૂર્ણ ન થાય ત્યાં સુધી આ સુવિધા બંધ રાખવામાં આવી છે."
                : "Uploads and library access remain disabled until security scanning and storage launch gates are completed. Official study resources remain available below."}
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/preparation/syllabus"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                <FileText className="size-3.5" aria-hidden="true" />
                <span>{gu ? "સત્તાવાર અભ્યાસક્રમ" : "Official Syllabus"}</span>
              </Link>
              <Link
                href="/preparation/papers"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                <FileText className="size-3.5" aria-hidden="true" />
                <span>{gu ? "અગાઉના પેપરો" : "Previous Papers"}</span>
              </Link>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Search & Filters */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex flex-1 items-center gap-2"
              >
                <Search
                  className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchDraft}
                  onChange={(e) =>
                    setSearchState({ value: e.target.value, syncedFrom: qParam })
                  }
                  placeholder={
                    gu
                      ? "શીર્ષક અથવા વિષય દ્વારા શોધો..."
                      : "Search approved PDFs by title or topic..."
                  }
                  aria-label={gu ? "સામગ્રી શોધો" : "Search materials"}
                  className="h-10 pl-9 pr-9 text-base sm:text-sm"
                />
                {searchDraft ? (
                  <button
                    type="button"
                    aria-label={gu ? "શોધ સાફ કરો" : "Clear search"}
                    onClick={() => {
                      setSearchState({ value: "", syncedFrom: qParam });
                      updateUrlParams({ q: null });
                    }}
                    className="absolute right-20 inline-flex size-8 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground active:opacity-80 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  className="min-h-10 shrink-0 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {gu ? "શોધો" : "Search"}
                </Button>
              </form>

              <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                <SheetTrigger
                  render={
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="min-h-10 shrink-0 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 md:hidden"
                    >
                      <Filter className="size-4" aria-hidden="true" />
                      <span>
                        {gu ? "ફિલ્ટર" : "Filters"}
                        {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                      </span>
                    </Button>
                  }
                />
                <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>
                      {gu ? "સામગ્રી ફિલ્ટર કરો" : "Filter materials"}
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-4">{filterControls}</div>
                </SheetContent>
              </Sheet>
            </div>

            <div className="hidden md:block">{filterControls}</div>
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
              title={gu ? "સામગ્રી લોડ થઈ શકી નથી" : "Could not load study materials"}
              description={errorMsg}
              onRetry={() => void loadMaterials(null)}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title={
                activeFilterCount > 0 || qParam
                  ? gu
                    ? "કોઈ મેળ ખાતી સામગ્રી મળી નથી"
                    : "No matching materials found"
                  : gu
                    ? "હજી સુધી કોઈ સામગ્રી પ્રકાશિત થઈ નથી"
                    : "No study materials published yet"
              }
              description={
                activeFilterCount > 0 || qParam
                  ? gu
                    ? "ફિલ્ટર બદલીને અથવા શોધ સાફ કરીને ફરી પ્રયાસ કરો."
                    : "Try clearing your search or adjusting exam/category filters."
                  : gu
                    ? "પ્રથમ અનામી PDF નોટ્સ શેર કરો અથવા સત્તાવાર અભ્યાસક્રમ જુઓ."
                    : "Be the first to share reviewed notes, or browse official exam syllabi and papers."
              }
              actionLabel={
                activeFilterCount > 0 || qParam
                  ? gu
                    ? "બધા ફિલ્ટર સાફ કરો"
                    : "Reset filters"
                  : uploadsEnabled
                    ? gu
                      ? "PDF શેર કરો"
                      : "Share PDF"
                    : undefined
              }
              onAction={
                activeFilterCount > 0 || qParam
                  ? () => {
                      setSearchState({ value: "", syncedFrom: qParam });
                      updateUrlParams({
                        examId: null,
                        stageId: null,
                        category: null,
                        language: null,
                        q: null,
                      });
                    }
                  : uploadsEnabled
                    ? () => router.push("/preparation/materials/upload")
                    : undefined
              }
            />
          ) : (
            <Frame>
              <FramePanel className="divide-y divide-border p-0">
                {items.map((item) => (
                  <MaterialListItem
                    key={item.id}
                    item={item}
                    locale={locale}
                    downloadsEnabled={downloadsEnabled}
                    downloadingId={downloadingId}
                    onDownload={(it) => void handleDownload(it)}
                    onReport={(it) => setReportTarget(it)}
                  />
                ))}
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
                onClick={() => void loadMaterials(nextCursor)}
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

      <MaterialReportDialog
        key={reportTarget?.id ?? "closed"}
        materialId={reportTarget?.id ?? null}
        materialTitle={reportTarget?.title ?? ""}
        open={Boolean(reportTarget)}
        onOpenChange={(open) => {
          if (!open) setReportTarget(null);
        }}
        locale={locale}
      />
    </PageContainer>
  );
}
