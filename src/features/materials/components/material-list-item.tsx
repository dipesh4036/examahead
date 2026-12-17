"use client";

import * as React from "react";
import { Download, Flag, Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  CATEGORY_LABELS,
  formatIstDateTime,
  formatMaterialBytes,
  LANGUAGE_LABELS,
} from "@/features/materials/i18n";
import type { PublicMaterialDto } from "@/features/materials/types";

export function MaterialListItem({
  item,
  locale,
  downloadsEnabled,
  downloadingId,
  onDownload,
  onReport,
}: {
  item: PublicMaterialDto;
  locale: "en" | "gu";
  downloadsEnabled: boolean;
  downloadingId: string | null;
  onDownload: (item: PublicMaterialDto) => void;
  onReport: (item: PublicMaterialDto) => void;
}) {
  const gu = locale === "gu";
  const isDownloading = downloadingId === item.id;

  return (
    <article className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{CATEGORY_LABELS[item.category][locale]}</Badge>
          <Badge variant="teal">{LANGUAGE_LABELS[item.language][locale]}</Badge>
          <span className="text-xs text-muted-foreground">
            {item.authorLabel}
          </span>
        </div>

        <h3 className="text-sm font-semibold text-foreground break-words">
          {item.title}
        </h3>

        {item.description ? (
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {item.description}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {item.examTitle}
            {item.stageName ? ` · ${item.stageName}` : ""}
          </span>
          <span className="tabular-nums">{formatMaterialBytes(item.byteSize)}</span>
          <span>
            {gu ? "શેર તારીખ:" : "Shared:"}{" "}
            {formatIstDateTime(item.sharedAtIso, locale)}
          </span>
          <span>
            {item.accessExpiresAtIso
              ? `${gu ? "ઉપલબ્ધ:" : "Available until:"} ${formatIstDateTime(item.accessExpiresAtIso, locale)} (IST)`
              : gu
                ? "પરીક્ષા પૂર્ણ તારીખ નિશ્ચિત નથી"
                : "Completion date not confirmed"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!downloadsEnabled || isDownloading}
          onClick={() => onDownload(item)}
          className="min-h-10 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9"
          title={
            !downloadsEnabled
              ? gu
                ? "ડાઉનલોડ હાલમાં બંધ છે"
                : "Downloads are currently disabled"
              : undefined
          }
        >
          {isDownloading ? (
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          <span>{gu ? "PDF ડાઉનલોડ" : "Download PDF"}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => onReport(item)}
          aria-label={
            gu ? `${item.title} ની જાણ કરો` : `Report ${item.title}`
          }
          className="min-h-10 gap-1 text-muted-foreground hover:text-foreground active:opacity-80 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9"
        >
          <Flag className="size-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">
            {gu ? "જાણ" : "Report"}
          </span>
        </Button>
      </div>
    </article>
  );
}

export function AnonymousLibraryNote({ locale }: { locale: "en" | "gu" }) {
  const gu = locale === "gu";
  return (
    <div className="flex items-start gap-2 text-xs text-muted-foreground">
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        {gu
          ? "સમુદાય દ્વારા શેર કરાયેલ અનામી PDF સામગ્રી. પરીક્ષા પૂર્ણ થયા પછી આપમેળે દૂર થાય છે (અનિશ્ચિત તારીખ માટે 180 દિવસની મર્યાદા)."
          : "Anonymous community-shared PDFs, reviewed before listing and removed after confirmed exam completion (180-day ceiling when completion date is unconfirmed)."}
      </span>
    </div>
  );
}
