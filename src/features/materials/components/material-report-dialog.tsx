"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/reui/alert";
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
import {
  MaterialsApiClientError,
  submitMaterialReport,
} from "@/features/materials/api-client";
import {
  mapMaterialApiError,
  REPORT_REASON_LABELS,
  type MaterialReportReasonDto,
} from "@/features/materials/i18n";
import { MATERIAL_REPORT_REASONS } from "@/features/materials/schema";

export function MaterialReportDialog({
  materialId,
  materialTitle,
  open,
  onOpenChange,
  locale,
}: {
  materialId: string | null;
  materialTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: "en" | "gu";
}) {
  const gu = locale === "gu";
  const [reason, setReason] = React.useState<MaterialReportReasonDto>("COPYRIGHT");
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setReason("COPYRIGHT");
      setNote("");
      setSubmitted(false);
      setErrorMsg(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialId || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await submitMaterialReport(materialId, {
        reason,
        note: note.trim() ? note.trim() : null,
      });
      setSubmitted(true);
    } catch (err) {
      const code =
        err instanceof MaterialsApiClientError ? err.code : "INTERNAL_ERROR";
      setErrorMsg(mapMaterialApiError(code, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {gu ? "સામગ્રીની જાણ કરો" : "Report study material"}
          </DialogTitle>
          <DialogDescription>
            {gu
              ? `"${materialTitle}" માટે સમસ્યા જણાવો. નોંધોમાં કોઈ અંગત માહિતી લખશો નહીં.`
              : `Flag an issue with "${materialTitle}". Do not include personal or sensitive details in your note.`}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="flex flex-col gap-4">
            <Alert variant="success">
              <AlertDescription>
                {gu
                  ? "તમારી જાણ નોંધાઈ ગઈ છે. સમીક્ષા ટીમ નીતિ મુજબ ચકાસણી કરશે."
                  : "Report received. Our moderation team will review it under platform policy. Reporting does not auto-delete items."}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                onClick={() => onOpenChange(false)}
              >
                {gu ? "બંધ કરો" : "Close"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-reason"
                className="text-xs font-medium text-foreground"
              >
                {gu ? "કારણ" : "Reason"}
              </label>
              <Select
                value={reason}
                onValueChange={(v) =>
                  setReason((v as MaterialReportReasonDto) ?? "COPYRIGHT")
                }
              >
                <SelectTrigger id="report-reason" className="w-full">
                  <SelectValue>
                    {REPORT_REASON_LABELS[reason][locale]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {MATERIAL_REPORT_REASONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {REPORT_REASON_LABELS[r][locale]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-note"
                className="text-xs font-medium text-foreground"
              >
                {gu ? "વધારાની નોંધ (વૈકલ્પિક, વધુમાં વધુ 300 અક્ષર)" : "Optional note (max 300 characters)"}
              </label>
              <textarea
                id="report-note"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  gu
                    ? "સમસ્યા વિશે ટૂંકમાં જણાવો..."
                    : "Brief factual context..."
                }
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              />
              <span className="text-xs text-muted-foreground tabular-nums">
                {note.length}/300
              </span>
            </div>

            {errorMsg ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMsg}</AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                {gu ? "રદ કરો" : "Cancel"}
              </Button>
              <Button
                type="submit"
                size="sm"
                className="active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                disabled={submitting}
              >
                {submitting
                  ? gu
                    ? "મોકલાઈ રહ્યું છે..."
                    : "Submitting..."
                  : gu
                    ? "જાણ મોકલો"
                    : "Submit report"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
