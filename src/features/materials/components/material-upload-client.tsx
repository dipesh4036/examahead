"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Languages,
  ShieldCheck,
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
import { Switch } from "@/components/reui/switch";
import {
  initiateUploadReservation,
  completeUploadReservation,
  putFileToSignedUrl,
  MaterialsApiClientError,
} from "@/features/materials/api-client";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_LANGUAGES,
  MAX_MATERIAL_BYTES,
} from "@/features/materials/schema";
import {
  CATEGORY_LABELS,
  formatMaterialBytes,
  LANGUAGE_LABELS,
  mapMaterialApiError,
  type MaterialExamOption,
} from "@/features/materials/i18n";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
} from "@/features/materials/types";

interface MaterialsFlagsProp {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
}

interface MaterialUploadClientProps {
  flags: MaterialsFlagsProp;
  exams: MaterialExamOption[];
}

type UploadPhase = "idle" | "initiating" | "uploading" | "completing" | "done";

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mat-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isPdfFile(file: File): boolean {
  if (file.type === "application/pdf") return true;
  return file.name.toLowerCase().endsWith(".pdf");
}

export function MaterialUploadClient({
  flags,
  exams,
}: MaterialUploadClientProps) {
  const [locale, setLocale] = React.useState<"en" | "gu">("en");
  const gu = locale === "gu";

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [examId, setExamId] = React.useState(exams[0]?.id ?? "");
  const [stageId, setStageId] = React.useState("");
  const [category, setCategory] = React.useState<MaterialCategoryDto>("NOTES");
  const [language, setLanguage] = React.useState<MaterialLanguageDto>("EN");
  const [anonymousAttribution, setAnonymousAttribution] = React.useState(true);
  const [permissionToShare, setPermissionToShare] = React.useState(false);
  const [noPiiAttestation, setNoPiiAttestation] = React.useState(false);

  const [phase, setPhase] = React.useState<UploadPhase>("idle");
  const [progressPct, setProgressPct] = React.useState(0);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [completedMaterialId, setCompletedMaterialId] = React.useState<string | null>(
    null
  );

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  const selectedExam = React.useMemo(
    () => exams.find((exam) => exam.id === examId) ?? null,
    [exams, examId]
  );

  const isBusy =
    phase === "initiating" || phase === "uploading" || phase === "completing";
  const uploadsBlocked = !flags.uploadsEnabled;

  function validateAndSetFile(file: File | null) {
    setFileError(null);
    setSubmitError(null);
    setCompletedMaterialId(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!isPdfFile(file)) {
      setSelectedFile(null);
      setFileError(
        gu
          ? "માત્ર PDF ફાઇલો (.pdf) જ અપલોડ કરી શકાય છે."
          : "Only PDF files (.pdf) are allowed."
      );
      return;
    }

    if (file.size < 64) {
      setSelectedFile(null);
      setFileError(
        gu
          ? "ફાઇલ ખાલી અથવા ખૂબ નાની છે (ઓછામાં ઓછી 64 B જરૂરી)."
          : "File is empty or too small (minimum 64 bytes required)."
      );
      return;
    }

    if (file.size > MAX_MATERIAL_BYTES) {
      setSelectedFile(null);
      setFileError(
        gu
          ? `ફાઇલનું કદ 10 MiB થી વધુ છે (${formatMaterialBytes(file.size)}).`
          : `File exceeds the 10 MiB limit (${formatMaterialBytes(file.size)}).`
      );
      return;
    }

    setSelectedFile(file);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploadsBlocked || isBusy) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSetFile(dropped);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!uploadsBlocked && !isBusy) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleExamChange(nextExamId: string) {
    setExamId(nextExamId);
    setStageId("");
  }

  function handleCancelUpload() {
    abortControllerRef.current?.abort();
  }

  function handleResetForAnother() {
    setSelectedFile(null);
    setFileError(null);
    setTitle("");
    setDescription("");
    setPermissionToShare(false);
    setNoPiiAttestation(false);
    setPhase("idle");
    setProgressPct(0);
    setSubmitError(null);
    setCompletedMaterialId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploadsBlocked || isBusy) return;

    setSubmitError(null);

    if (!selectedFile) {
      setFileError(
        gu
          ? "કૃપા કરીને અપલોડ કરવા માટે PDF ફાઇલ પસંદ કરો."
          : "Please select a PDF file to upload."
      );
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 4 || trimmedTitle.length > 160) {
      setSubmitError(
        gu
          ? "શીર્ષક 4 થી 160 અક્ષરોનું હોવું જરૂરી છે."
          : "Title must be between 4 and 160 characters."
      );
      return;
    }

    if (!examId) {
      setSubmitError(
        gu ? "કૃપા કરીને પરીક્ષા પસંદ કરો." : "Please select an exam."
      );
      return;
    }

    if (!permissionToShare || !noPiiAttestation) {
      setSubmitError(
        gu
          ? "અપલોડ કરતા પહેલાં બંને ઘોષણાઓ (કૉપિરાઇટ અને વ્યક્તિગત માહિતી ન હોવી) સ્વીકારવી જરૂરી છે."
          : "Both copyright permission and no-PII attestations are required before uploading."
      );
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setPhase("initiating");
      setProgressPct(0);

      const reservation = await initiateUploadReservation({
        examId,
        stageId: stageId || null,
        title: trimmedTitle,
        description: description.trim() ? description.trim() : null,
        category,
        language,
        declaredBytes: selectedFile.size,
        mimeType: "application/pdf",
        permissionToShare: true,
        noPiiAttestation: true,
        idempotencyKey: createIdempotencyKey(),
      });

      setPhase("uploading");
      await putFileToSignedUrl({
        url: reservation.upload.url,
        headers: reservation.upload.headers,
        file: selectedFile,
        signal: controller.signal,
        onProgress: (pct) => setProgressPct(pct),
      });

      setProgressPct(100);
      setPhase("completing");
      const completed = await completeUploadReservation(reservation.reservationId);

      setCompletedMaterialId(completed.materialId);
      setPhase("done");
    } catch (err) {
      setPhase("idle");
      if (err instanceof MaterialsApiClientError) {
        if (err.code === "UPLOAD_ABORTED") {
          setSubmitError(
            gu ? "અપલોડ રદ કરવામાં આવ્યું છે." : "Upload was cancelled."
          );
        } else {
          setSubmitError(mapMaterialApiError(err.code, locale));
        }
      } else {
        setSubmitError(mapMaterialApiError(undefined, locale));
      }
    } finally {
      abortControllerRef.current = null;
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/preparation/materials"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span>{gu ? "સામગ્રી" : "Materials"}</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <Link
              href="/preparation/materials/mine"
              className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-primary transition-colors hover:bg-accent"
            >
              {gu ? "મારા અપલોડ્સ" : "My Uploads"}
            </Link>
          </div>
          <h1 className="type-page-heading break-words text-foreground">
            {gu ? "અભ્યાસ સામગ્રી શેર કરો" : "Share Study Material"}
          </h1>
          <p className="type-meta break-words text-muted-foreground">
            {gu
              ? "સમુદાય સાથે ચકાસાયેલ PDF નોટ્સ અને અભ્યાસ માર્ગદર્શિકા શેર કરો."
              : "Upload PDF notes, solved papers, or syllabus guides for moderation review."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLocale((prev) => (prev === "en" ? "gu" : "en"))}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-hover"
          aria-label={gu ? "Switch language to English" : "ભાષા ગુજરાતીમાં બદલો"}
        >
          <Languages className="size-4 text-primary" />
          <span>{gu ? "English" : "ગુજરાતી"}</span>
        </button>
      </div>

      {uploadsBlocked && (
        <Alert variant="warning" className="mb-6">
          <AlertTriangle className="size-4" />
          <AlertTitle>
            {gu ? "અપલોડ હાલમાં બંધ છે" : "Uploads Currently Disabled"}
          </AlertTitle>
          <AlertDescription>
            {gu
              ? "સમુદાય અભ્યાસ સામગ્રી અપલોડ કરવાની સુવિધા હાલમાં બંધ છે. તમે તમારા અગાઉના અપલોડ્સ જોઈ શકો છો."
              : "Community study material uploads are currently disabled by policy. Form submission is disabled."}
          </AlertDescription>
        </Alert>
      )}

      {phase === "done" && completedMaterialId && (
        <Alert variant="success" className="mb-6">
          <CheckCircle2 className="size-4" />
          <AlertTitle>
            {gu
              ? "સામગ્રી સફળતાપૂર્વક અપલોડ થઈ ગઈ છે"
              : "Material Uploaded & Queued for Review"}
          </AlertTitle>
          <AlertDescription className="space-y-3">
            <p className="break-words">
              {gu
                ? "તમારી PDF સુરક્ષા સ્કેન અને મધ્યસ્થતા સમીક્ષા માટે કતારમાં મૂકવામાં આવી છે."
                : "Your PDF has been uploaded and queued for automated security scanning and moderation review."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/preparation/materials/mine"
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                {gu ? "મારા અપલોડ્સમાં જુઓ" : "View in My Uploads"}
              </Link>
              <button
                type="button"
                onClick={handleResetForAnother}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover"
              >
                {gu ? "બીજી ફાઇલ અપલોડ કરો" : "Upload Another PDF"}
              </button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <Frame spacing="lg">
          <FrameHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FrameTitle className="break-words">
                {gu ? "PDF ફાઇલ અને વિગતો" : "PDF File & Material Details"}
              </FrameTitle>
              <Badge variant="primary-light">
                {gu ? "મહત્તમ 10 MiB • માત્ર PDF" : "Max 10 MiB • PDF Only"}
              </Badge>
            </div>
            <FrameDescription className="break-words">
              {gu
                ? "બધી સામગ્રી પ્રકાશિત થાય તે પહેલાં સુરક્ષા સ્કેન અને સમીક્ષામાંથી પસાર થાય છે."
                : "All uploads undergo malware scanning and moderation before appearing in the public library."}
            </FrameDescription>
          </FrameHeader>

          <FramePanel className="space-y-6">
            {/* Drag & Drop PDF Zone */}
            <div className="space-y-2">
              <label
                htmlFor="material-pdf-input"
                className="block text-sm font-medium text-foreground"
              >
                {gu ? "PDF દસ્તાવેજ *" : "PDF Document *"}
              </label>

              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={[
                  "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition-colors",
                  isDragging
                    ? "border-primary bg-accent"
                    : "border-border bg-muted/30",
                  uploadsBlocked || isBusy
                    ? "cursor-not-allowed bg-muted/40"
                    : "cursor-pointer hover:border-primary/60 hover:bg-accent/40",
                ].join(" ")}
                onClick={() => {
                  if (!uploadsBlocked && !isBusy) {
                    fileInputRef.current?.click();
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  id="material-pdf-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploadsBlocked || isBusy}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    validateAndSetFile(file);
                  }}
                />

                {selectedFile ? (
                  <div className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                        <FileText className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatMaterialBytes(selectedFile.size)} • PDF
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        validateAndSetFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={gu ? "ફાઇલ દૂર કરો" : "Remove selected file"}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                      <Upload className="size-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground break-words">
                      {gu
                        ? "PDF ફાઇલ અહીં ખેંચો અને મૂકો, અથવા પસંદ કરવા ક્લિક કરો"
                        : "Drag & drop your PDF here, or click to browse"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {gu
                        ? "માત્ર .pdf ફાઇલ • મહત્તમ કદ 10 MiB"
                        : "Accepted format: .pdf • Maximum size: 10 MiB"}
                    </p>
                  </div>
                )}
              </div>

              {fileError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {fileError}
                </p>
              )}
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="material-title"
                className="block text-sm font-medium text-foreground"
              >
                {gu ? "શીર્ષક *" : "Title *"}
              </label>
              <input
                id="material-title"
                type="text"
                required
                minLength={4}
                maxLength={160}
                disabled={uploadsBlocked || isBusy}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  gu
                    ? "દા.ત., GPSC વર્ગ 1-2 ભારતીય બંધારણ શોર્ટ નોટ્સ"
                    : "e.g., GPSC Class 1-2 Indian Polity Revision Notes"
                }
                className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
              />
            </div>

            {/* Description / Subject notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="material-description"
                className="block text-sm font-medium text-foreground"
              >
                {gu ? "વિષય નોંધ / વર્ણન (વૈકલ્પિક)" : "Subject Notes / Description (Optional)"}
              </label>
              <textarea
                id="material-description"
                rows={3}
                maxLength={500}
                disabled={uploadsBlocked || isBusy}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  gu
                    ? "આ PDF માં કયા વિષયો અથવા પ્રકરણો આવરી લેવામાં આવ્યા છે તે જણાવો..."
                    : "Summarize topics, chapters, or exam paper year covered in this PDF..."
                }
                className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
              />
              <p className="text-xs text-muted-foreground tabular-nums">
                {description.length}/500
              </p>
            </div>

            {/* Exam & Stage */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="material-exam"
                  className="block text-sm font-medium text-foreground"
                >
                  {gu ? "પરીક્ષા *" : "Exam *"}
                </label>
                <select
                  id="material-exam"
                  required
                  disabled={uploadsBlocked || isBusy || exams.length === 0}
                  value={examId}
                  onChange={(e) => handleExamChange(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
                >
                  {exams.length === 0 ? (
                    <option value="">
                      {gu ? "કોઈ સક્રિય પરીક્ષા ઉપલબ્ધ નથી" : "No exams available"}
                    </option>
                  ) : (
                    exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="material-stage"
                  className="block text-sm font-medium text-foreground"
                >
                  {gu ? "પરીક્ષા તબક્કો (વૈકલ્પિક)" : "Exam Stage (Optional)"}
                </label>
                <select
                  id="material-stage"
                  disabled={
                    uploadsBlocked ||
                    isBusy ||
                    !selectedExam ||
                    selectedExam.stages.length === 0
                  }
                  value={stageId}
                  onChange={(e) => setStageId(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
                >
                  <option value="">
                    {gu ? "બધા તબક્કા / સામાન્ય" : "All stages / General"}
                  </option>
                  {selectedExam?.stages.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category & Language */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="material-category"
                  className="block text-sm font-medium text-foreground"
                >
                  {gu ? "શ્રેણી *" : "Category *"}
                </label>
                <select
                  id="material-category"
                  disabled={uploadsBlocked || isBusy}
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as MaterialCategoryDto)
                  }
                  className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
                >
                  {MATERIAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat][locale]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="material-language"
                  className="block text-sm font-medium text-foreground"
                >
                  {gu ? "સામગ્રીની ભાષા *" : "Material Language *"}
                </label>
                <select
                  id="material-language"
                  disabled={uploadsBlocked || isBusy}
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as MaterialLanguageDto)
                  }
                  className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
                >
                  {MATERIAL_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {LANGUAGE_LABELS[lang][locale]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Anonymous Public Attribution Switch & Notice */}
            <div className="rounded-lg border border-border bg-muted/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 shrink-0 text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      {gu
                        ? "અનામી જાહેર લેખક પ્રદર્શન"
                        : "Anonymous Public Attribution"}
                    </span>
                    <Badge variant="info-light">Anonymous</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground break-words">
                    {gu
                      ? "ગોપનીયતા માટે, જાહેર લાઇબ્રેરીમાં તમારું નામ કે ઈમેલ ક્યારેય દર્શાવવામાં આવતું નથી — બધા અપલોડ્સ 'Anonymous' તરીકે પ્રકાશિત થાય છે."
                      : "For student privacy, your name and email are never shown publicly. All approved materials display author as Anonymous."}
                  </p>
                </div>

                <Switch
                  checked={anonymousAttribution}
                  onCheckedChange={(checked) => setAnonymousAttribution(checked)}
                  disabled={uploadsBlocked || isBusy}
                  aria-label={
                    gu
                      ? "અનામી જાહેર લેખક પ્રદર્શન"
                      : "Anonymous public attribution"
                  }
                />
              </div>
              {!anonymousAttribution && (
                <p className="mt-2 text-xs font-medium text-warning-foreground">
                  {gu
                    ? "નોંધ: પ્લેટફોર્મ નીતિ મુજબ જાહેર યાદીમાં હજુ પણ 'Anonymous' જ દેખાશે."
                    : "Note: Platform policy still enforces Anonymous attribution on all public material listings."}
                </p>
              )}
            </div>

            {/* Required Attestations */}
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
              <label className="flex min-h-11 cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={permissionToShare}
                  disabled={uploadsBlocked || isBusy}
                  onChange={(e) => setPermissionToShare(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="text-sm text-foreground break-words">
                  {gu
                    ? "હું ખાતરી આપું છું કે આ PDF મારી પોતાની નોટ્સ છે અથવા મને તે શેર કરવાની કાયદેસરની પરવાનગી છે, અને તે કૉપિરાઇટનું ઉલ્લંઘન કરતી નથી."
                    : "I confirm that this PDF is my own work or I have permission to share it, and it does not infringe copyright or contain leaked exam papers."}
                </span>
              </label>

              <label className="flex min-h-11 cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={noPiiAttestation}
                  disabled={uploadsBlocked || isBusy}
                  onChange={(e) => setNoPiiAttestation(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="text-sm text-foreground break-words">
                  {gu
                    ? "હું ખાતરી આપું છું કે આ દસ્તાવેજમાં કોઈ પણ વ્યક્તિનો ફોન નંબર, ઈમેલ, રોલ નંબર અથવા અન્ય અંગત માહિતી (PII) સામેલ નથી."
                    : "I attest that this document contains no personal identifiable information (phone numbers, emails, admit cards, or private student data)."}
                </span>
              </label>
            </div>

            {/* Upload Progress Bar */}
            {isBusy && (
              <div className="space-y-2 rounded-lg border border-border bg-accent/40 p-4">
                <div className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                  <span>
                    {phase === "initiating" &&
                      (gu ? "અપલોડ સત્ર શરૂ થઈ રહ્યું છે..." : "Preparing upload...")}
                    {phase === "uploading" &&
                      (gu ? "PDF અપલોડ થઈ રહ્યું છે..." : "Uploading PDF...")}
                    {phase === "completing" &&
                      (gu
                        ? "અપલોડ પૂર્ણ થઈ રહ્યું છે..."
                        : "Finalizing & queuing scan...")}
                  </span>
                  <span className="tabular-nums">{progressPct}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full bg-primary transition-[width] duration-200 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {submitError && (
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertTitle>{gu ? "અપલોડ નિષ્ફળ" : "Upload Error"}</AlertTitle>
                <AlertDescription className="break-words">
                  {submitError}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {phase === "uploading" && (
                <button
                  type="button"
                  onClick={handleCancelUpload}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover"
                >
                  {gu ? "રદ કરો" : "Cancel Upload"}
                </button>
              )}
              <button
                type="submit"
                disabled={uploadsBlocked || isBusy}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
              >
                <Upload className="size-4 shrink-0" />
                <span>
                  {isBusy
                    ? gu
                      ? "અપલોડ થઈ રહ્યું છે..."
                      : "Uploading..."
                    : gu
                      ? "સમીક્ષા માટે અપલોડ કરો"
                      : "Upload for Review"}
                </span>
              </button>
            </div>
          </FramePanel>
        </Frame>
      </form>
    </div>
  );
}
