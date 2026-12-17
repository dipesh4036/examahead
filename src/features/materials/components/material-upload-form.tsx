"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { useMaterialUpload } from "@/features/materials/hooks/use-material-upload";
import {
  CATEGORY_LABELS,
  formatMaterialBytes,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  type MaterialExamOption,
} from "@/features/materials/i18n";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_LANGUAGES,
  MAX_MATERIAL_BYTES,
} from "@/features/materials/schema";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
} from "@/features/materials/types";

const MIN_MATERIAL_BYTES = 64;

function sanitizeDisplayFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "document.pdf";
  return base.replace(/[^\w.\- ()]/g, "_").slice(0, 120);
}

export function MaterialUploadForm({
  enabled,
  uploadsEnabled,
  exams,
  initialExamId = "",
}: {
  enabled: boolean;
  uploadsEnabled: boolean;
  exams: MaterialExamOption[];
  initialExamId?: string;
}) {
  const { locale } = useDashboard();
  const gu = locale === "gu";

  const [examId, setExamId] = React.useState(() =>
    exams.some((e) => e.id === initialExamId) ? initialExamId : ""
  );
  const [stageId, setStageId] = React.useState<string>("none");
  const [category, setCategory] = React.useState<MaterialCategoryDto>("NOTES");
  const [language, setLanguage] = React.useState<MaterialLanguageDto>("EN");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");

  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [permissionToShare, setPermissionToShare] = React.useState(false);
  const [noPiiAttestation, setNoPiiAttestation] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const {
    phase,
    progress,
    errorCode,
    reservationId,
    isActive,
    startUpload,
    retryCompletion,
    cancelUpload,
    resetAttempt,
  } = useMaterialUpload();

  const selectedExam = React.useMemo(
    () => exams.find((e) => e.id === examId) ?? null,
    [exams, examId]
  );

  const handleExamChange = (nextExamId: string | null) => {
    setExamId(nextExamId ?? "");
    setStageId("none");
  };

  const validateAndSetFile = (candidate: File | null) => {
    setFileError(null);
    if (!candidate) {
      setFile(null);
      return;
    }
    const isPdfMime =
      candidate.type === "application/pdf" ||
      candidate.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime) {
      setFile(null);
      setFileError(
        gu
          ? "માત્ર PDF (.pdf) ફાઇલો જ માન્ય છે."
          : "Only PDF (.pdf) files are accepted."
      );
      return;
    }
    if (
      candidate.size < MIN_MATERIAL_BYTES ||
      candidate.size > MAX_MATERIAL_BYTES
    ) {
      setFile(null);
      setFileError(
        gu
          ? "ફાઇલનું કદ 64 bytes થી 10 MiB ની વચ્ચે હોવું જોઈએ."
          : "PDF size must be between 64 bytes and 10 MiB."
      );
      return;
    }
    setFile(candidate);
  };

  const trimmedTitle = title.trim();
  const canSubmit =
    enabled &&
    uploadsEnabled &&
    !isActive &&
    phase !== "quarantined" &&
    Boolean(examId) &&
    trimmedTitle.length >= 4 &&
    trimmedTitle.length <= 160 &&
    Boolean(file) &&
    permissionToShare &&
    noPiiAttestation;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !file) return;
    await startUpload(
      {
        examId,
        stageId: stageId !== "none" ? stageId : null,
        title: trimmedTitle,
        description: description.trim() ? description.trim() : null,
        category,
        language,
        declaredBytes: file.size,
        mimeType: "application/pdf",
        permissionToShare: true,
        noPiiAttestation: true,
      },
      file
    );
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={gu ? "અભ્યાસ સામગ્રી (PDF) શેર કરો" : "Share study material"}
        description={
          gu
            ? "વિદ્યાર્થી સમુદાય સાથે અનામી રીતે PDF નોટ્સ શેર કરો. પ્રકાશન પહેલાં સુરક્ષા અને નીતિ સમીક્ષા કરવામાં આવશે."
            : "Share PDF notes anonymously with Gujarat exam aspirants. Uploads enter quarantine and require security + moderation review before listing."
        }
        actions={
          <Link
            href="/preparation/materials"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{gu ? "લાઇબ્રેરી પર પાછા જાઓ" : "Back to library"}</span>
          </Link>
        }
      />

      {!enabled || !uploadsEnabled ? (
        <Alert>
          <AlertTitle>
            {gu ? "અપલોડ હાલમાં બંધ છે" : "Uploads are currently disabled"}
          </AlertTitle>
          <AlertDescription>
            {gu
              ? "સુરક્ષા સ્કેનર અને સ્ટોરેજ ચકાસણી પૂર્ણ ન થાય ત્યાં સુધી નવા PDF અપલોડ બંધ રાખવામાં આવ્યા છે."
              : "New PDF uploads remain disabled until production storage, malware scanning, and cleanup launch gates are met."}
          </AlertDescription>
        </Alert>
      ) : null}

      {phase === "quarantined" ? (
        <Frame>
          <FramePanel className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-foreground">
                  {gu
                    ? "PDF ક્વોરેન્ટાઇનમાં સુરક્ષિત રીતે પ્રાપ્ત થઈ"
                    : "PDF received in quarantine"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {gu
                    ? "તમારી ફાઇલ સુરક્ષા સ્કેન અને મોડરેશન સમીક્ષા માટે કતારમાં છે. મંજૂરી મળ્યા પછી જ તે લાઇબ્રેરીમાં દેખાશે."
                    : "Your upload is quarantined for security scanning and moderation review. It is not published yet."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/preparation/materials/mine"
                className="inline-flex min-h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                {gu ? "મારા અપલોડ્સ જુઓ" : "View in My uploads"}
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  resetAttempt();
                  setTitle("");
                  setDescription("");
                  setFile(null);
                  setPermissionToShare(false);
                  setNoPiiAttestation(false);
                }}
                className="min-h-10 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
              >
                {gu ? "બીજી PDF શેર કરો" : "Share another PDF"}
              </Button>
            </div>
          </FramePanel>
        </Frame>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Step 1: Exam & Metadata */}
          <Frame>
            <FramePanel className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {gu ? "પગલું 1: પરીક્ષા અને વિગતો" : "Step 1: Exam & material details"}
                </h2>
                <Badge variant="neutral">
                  {gu ? "પગલું 1 / 3" : "1 of 3"}
                </Badge>
              </div>

              {exams.length === 0 ? (
                <Alert variant="warning">
                  <AlertDescription>
                    {gu
                      ? "હાલમાં કોઈ સક્રિય પરીક્ષા કેટલોગ ઉપલબ્ધ નથી."
                      : "No exams are available in the catalog right now."}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="mat-exam"
                    className="text-xs font-medium text-foreground"
                  >
                    {gu ? "પરીક્ષા *" : "Exam *"}
                  </label>
                  <Select
                    value={examId}
                    onValueChange={handleExamChange}
                    disabled={isActive || exams.length === 0}
                  >
                    <SelectTrigger id="mat-exam" className="w-full">
                      <SelectValue
                        placeholder={gu ? "પરીક્ષા પસંદ કરો" : "Select an exam"}
                      >
                        {selectedExam?.title ??
                          (gu ? "પરીક્ષા પસંદ કરો" : "Select an exam")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((ex) => (
                        <SelectItem key={ex.id} value={ex.id}>
                          {ex.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="mat-stage"
                    className="text-xs font-medium text-foreground"
                  >
                    {gu ? "તબક્કો (વૈકલ્પિક)" : "Stage (optional)"}
                  </label>
                  <Select
                    value={stageId}
                    onValueChange={(v) => setStageId(v ?? "none")}
                    disabled={
                      isActive ||
                      !selectedExam ||
                      selectedExam.stages.length === 0
                    }
                  >
                    <SelectTrigger id="mat-stage" className="w-full">
                      <SelectValue
                        placeholder={gu ? "તબક્કો પસંદ કરો" : "All / General"}
                      >
                        {stageId === "none"
                          ? gu
                            ? "સામાન્ય / બધા તબક્કા"
                            : "General / All stages"
                          : (selectedExam?.stages.find((s) => s.id === stageId)
                              ?.name ?? stageId)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        {gu ? "સામાન્ય / બધા તબક્કા" : "General / All stages"}
                      </SelectItem>
                      {(selectedExam?.stages ?? []).map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="mat-category"
                    className="text-xs font-medium text-foreground"
                  >
                    {gu ? "સામગ્રીનો પ્રકાર *" : "Category *"}
                  </label>
                  <Select
                    value={category}
                    onValueChange={(v) =>
                      setCategory((v as MaterialCategoryDto) ?? "NOTES")
                    }
                    disabled={isActive}
                  >
                    <SelectTrigger id="mat-category" className="w-full">
                      <SelectValue>
                        {CATEGORY_LABELS[category][locale]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {CATEGORY_LABELS[c][locale]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="mat-language"
                    className="text-xs font-medium text-foreground"
                  >
                    {gu ? "ભાષા *" : "Language *"}
                  </label>
                  <Select
                    value={language}
                    onValueChange={(v) =>
                      setLanguage((v as MaterialLanguageDto) ?? "EN")
                    }
                    disabled={isActive}
                  >
                    <SelectTrigger id="mat-language" className="w-full">
                      <SelectValue>
                        {LANGUAGE_LABELS[language][locale]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_LANGUAGES.map((lang) => (
                        <SelectItem key={lang} value={lang}>
                          {LANGUAGE_LABELS[lang][locale]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mat-title"
                  className="text-xs font-medium text-foreground"
                >
                  {gu ? "શીર્ષક (4–160 અક્ષર) *" : "Title (4–160 characters) *"}
                </label>
                <Input
                  id="mat-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  minLength={4}
                  maxLength={160}
                  disabled={isActive}
                  required
                  placeholder={
                    gu
                      ? "દા.ત. GPSC બંધારણ ટૂંકા મુદ્દાઓ"
                      : "e.g. GPSC Indian Polity Short Revision Notes"
                  }
                  className="text-base sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mat-desc"
                  className="text-xs font-medium text-foreground"
                >
                  {gu
                    ? "વર્ણન (વૈકલ્પિક, વધુમાં વધુ 500 અક્ષર)"
                    : "Description (optional, max 500 characters)"}
                </label>
                <textarea
                  id="mat-desc"
                  rows={2}
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={isActive}
                  placeholder={
                    gu
                      ? "વિષયો અથવા આવરી લેવાયેલ પ્રકરણો..."
                      : "Topics covered or revision scope..."
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                />
              </div>
            </FramePanel>
          </Frame>

          {/* Step 2: PDF Selection */}
          <Frame>
            <FramePanel className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {gu ? "પગલું 2: PDF ફાઇલ પસંદ કરો" : "Step 2: Select PDF file"}
                </h2>
                <Badge variant="neutral">
                  {gu ? "પગલું 2 / 3" : "2 of 3"}
                </Badge>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isActive) setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (isActive) return;
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  validateAndSetFile(dropped);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors",
                  dragOver ? "border-primary bg-selected" : "border-border bg-secondary/40"
                )}
              >
                <FileUp className="size-6 text-primary" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">
                  {gu
                    ? "PDF અહીં ખેંચીને મૂકો અથવા ફાઇલ પસંદ કરો"
                    : "Drop a PDF here or choose from device"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {gu
                    ? "માત્ર PDF · 64 B થી 10 MiB · સીધો સુરક્ષિત અપલોડ"
                    : "PDF only · 64 B to 10 MiB · Direct encrypted upload"}
                </p>
                <input
                  ref={fileInputRef}
                  id="mat-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  aria-label={gu ? "PDF ફાઇલ પસંદ કરો" : "Select PDF file"}
                  disabled={isActive}
                  onChange={(e) =>
                    validateAndSetFile(e.target.files?.[0] ?? null)
                  }
                  className="sr-only"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isActive}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 min-h-10 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {gu ? "PDF પસંદ કરો" : "Choose PDF"}
                </Button>
              </div>

              {file ? (
                <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {sanitizeDisplayFilename(file.name)}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatMaterialBytes(file.size)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isActive}
                    aria-label={gu ? "ફાઇલ દૂર કરો" : "Remove file"}
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="active:opacity-80 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              ) : null}

              {fileError ? (
                <Alert variant="destructive">
                  <AlertDescription>{fileError}</AlertDescription>
                </Alert>
              ) : null}
            </FramePanel>
          </Frame>

          {/* Step 3: Attestations & Progress */}
          <Frame>
            <FramePanel className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {gu
                    ? "પગલું 3: ગોપનીયતા અને ખાતરી"
                    : "Step 3: Privacy & attestations"}
                </h2>
                <Badge variant="neutral">
                  {gu ? "પગલું 3 / 3" : "3 of 3"}
                </Badge>
              </div>

              <Alert>
                <ShieldAlert className="size-4" aria-hidden="true" />
                <AlertTitle>
                  {gu ? "અનામી શેરિંગ અંગે મહત્વપૂર્ણ નોંધ" : "About anonymous attribution"}
                </AlertTitle>
                <AlertDescription>
                  {gu
                    ? "અન્ય વિદ્યાર્થીઓને તમારું નામ દેખાશે નહીં, પરંતુ PDF ની અંદર લખેલી માહિતી આપમેળે દૂર થતી નથી. અપલોડ કરતા પહેલાં તમારું નામ, રોલ નંબર અથવા હોલ ટિકિટ દૂર કરો."
                    : "Your account identity is hidden from other students, but ExamAhead does not automatically scrub text or metadata inside the PDF. Remove any personal details before uploading. Approved files are removed after exam completion (or 180 days if unconfirmed)."}
                </AlertDescription>
              </Alert>

              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
                <Checkbox
                  checked={permissionToShare}
                  onCheckedChange={(v) => setPermissionToShare(v === true)}
                  disabled={isActive}
                />
                <span className="text-sm text-foreground">
                  {gu
                    ? "હું ખાતરી આપું છું કે મને આ અભ્યાસ સામગ્રી શેર કરવાની પરવાનગી છે."
                    : "I confirm I have permission to share this study material."}
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
                <Checkbox
                  checked={noPiiAttestation}
                  onCheckedChange={(v) => setNoPiiAttestation(v === true)}
                  disabled={isActive}
                />
                <span className="text-sm text-foreground">
                  {gu
                    ? "આ PDF માં કોઈ અંગત માહિતી, હોલ ટિકિટ, આધાર, લીક થયેલ પેપર કે પ્રતિબંધિત સામગ્રી નથી."
                    : "This PDF contains no personal/private information, hall tickets, Aadhaar, leaked papers, or prohibited content."}
                </span>
              </label>

              {isActive ? (
                <div className="flex flex-col gap-2 rounded-md border border-border bg-secondary/40 p-3">
                  <div className="flex items-center justify-between text-xs font-medium text-foreground">
                    <span className="flex items-center gap-1.5">
                      <Loader2
                        className="size-3.5 motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                      {phase === "reserving"
                        ? gu
                          ? "અપલોડ સ્લોટ આરક્ષિત થઈ રહ્યો છે..."
                          : "Reserving upload slot..."
                        : phase === "uploading"
                          ? gu
                            ? `PDF અપલોડ થઈ રહી છે (${progress}%)...`
                            : `Uploading PDF (${progress}%)...`
                          : gu
                            ? "ક્વોરેન્ટાઇન ચકાસણી પૂર્ણ થઈ રહી છે..."
                            : "Finalizing quarantine check..."}
                    </span>
                    <span className="tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full w-full origin-left bg-primary transition-transform duration-200 motion-reduce:transition-none"
                      style={{
                        transform: `scaleX(${(phase === "completing" ? 100 : progress) / 100})`,
                      }}
                    />
                  </div>
                  {phase === "uploading" ? (
                    <div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={cancelUpload}
                        className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                      >
                        {gu ? "અપલોડ રદ કરો" : "Cancel upload"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {phase === "error" && errorCode ? (
                <Alert variant="destructive">
                  <AlertDescription className="flex flex-col gap-2">
                    <span>{mapMaterialApiError(errorCode, locale)}</span>
                    <div className="flex flex-wrap gap-2">
                      {reservationId ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void retryCompletion()}
                          className="gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                        >
                          <RefreshCw className="size-3.5" aria-hidden="true" />
                          <span>
                            {gu ? "પૂર્ણતા ફરી પ્રયાસ કરો" : "Retry completion"}
                          </span>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={resetAttempt}
                        className="active:opacity-80 disabled:pointer-events-none disabled:opacity-50"
                      >
                        {gu ? "નવો પ્રયાસ શરૂ કરો" : "Start fresh attempt"}
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="min-h-10 active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {gu ? "ક્વોરેન્ટાઇનમાં અપલોડ કરો" : "Upload to quarantine"}
                </Button>
              </div>
            </FramePanel>
          </Frame>
        </form>
      )}
    </PageContainer>
  );
}
