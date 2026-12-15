"use client";

import * as React from "react";
import { Check, Info } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { DocumentChecklistStatus } from "@/features/workspace/types";

const STATUS_META: Record<
  DocumentChecklistStatus,
  { label: string; variant: "success" | "warning" | "neutral" }
> = {
  ready: { label: "Ready", variant: "success" },
  needs_renewal: { label: "Needs renewal", variant: "warning" },
  missing: { label: "Not ready", variant: "neutral" },
};

export function DocumentsChecklistView() {
  const { locale, documents, updateDocumentItem } = useDashboard();
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});

  const readyCount = documents.filter((d) => d.status === "ready").length;
  const renewalCount = documents.filter((d) => d.status === "needs_renewal").length;

  const commitNote = (id: string, currentNote: string) => {
    const draft = noteDrafts[id];
    if (draft === undefined || draft === currentNote) return;
    updateDocumentItem(id, { note: draft });
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "દસ્તાવેજ ચેકલિસ્ટ" : "Document Checklist"}
        description="Manually track certificate readiness and applicable expiry dates. No document uploads."
        actions={
          <Badge variant="neutral">
            Ready:{" "}
            <span className="font-mono tabular-nums">
              {readyCount}/{documents.length}
            </span>
          </Badge>
        }
      />

      <div className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Total Items</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {documents.length}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Ready</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {readyCount}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Needs Renewal</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {renewalCount}
          </span>
        </div>
      </div>

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-brass-text" aria-hidden="true" />
        <span>
          Personal preparation checklist only. Certificate validity periods (such as EWS or Non-Creamy Layer financial-year cut-offs) vary by advertisement. ExamAhead does not assume universal validity dates or store file uploads.
        </span>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          title="No checklist items yet"
          description="Your personal document readiness checklist is currently empty."
        />
      ) : (
        <>
          {/* Mobile stacked cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {documents.map((doc) => {
              const meta = STATUS_META[doc.status];
              const noteVal = noteDrafts[doc.id] ?? doc.note;
              const noteDirty =
                noteDrafts[doc.id] !== undefined && noteDrafts[doc.id] !== doc.note;
              return (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <Badge variant="neutral" className="w-fit">
                        {doc.category}
                      </Badge>
                      <span className="text-sm font-semibold text-foreground">
                        {locale === "gu" ? doc.titleGu : doc.title}
                      </span>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Select
                      value={doc.status}
                      onValueChange={(val) => {
                        if (val) {
                          updateDocumentItem(doc.id, {
                            status: val as DocumentChecklistStatus,
                          });
                        }
                      }}
                    >
                      <SelectTrigger
                        aria-label={`Status for ${doc.title}`}
                        className="min-h-11"
                      >
                        <SelectValue>{meta.label}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ready">Ready</SelectItem>
                        <SelectItem value="needs_renewal">Needs renewal</SelectItem>
                        <SelectItem value="missing">Not ready</SelectItem>
                      </SelectContent>
                    </Select>

                    <Input
                      type="date"
                      value={doc.expiryDateIso ?? ""}
                      onChange={(e) =>
                        updateDocumentItem(doc.id, {
                          expiryDateIso: e.target.value || null,
                        })
                      }
                      aria-label={`Expiry date for ${doc.title}`}
                      className="min-h-11 font-mono text-base"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Input
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [doc.id]: e.target.value }))
                      }
                      onBlur={() => commitNote(doc.id, doc.note)}
                      placeholder="Add personal note..."
                      aria-label={`Note for ${doc.title}`}
                      className="min-h-11 flex-1 text-base"
                    />
                    {noteDirty ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11 shrink-0"
                        aria-label={`Save note for ${doc.title}`}
                        onClick={() => commitNote(doc.id, doc.note)}
                      >
                        <Check className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Document</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applicable Expiry</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => {
                  const meta = STATUS_META[doc.status];
                  const noteVal = noteDrafts[doc.id] ?? doc.note;
                  const noteDirty =
                    noteDrafts[doc.id] !== undefined && noteDrafts[doc.id] !== doc.note;
                  return (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <Badge variant="neutral">{doc.category}</Badge>
                      </TableCell>
                      <TableCell className="min-w-52 font-medium">
                        {locale === "gu" ? doc.titleGu : doc.title}
                      </TableCell>
                      <TableCell>
                        <div className="w-40">
                          <Select
                            value={doc.status}
                            onValueChange={(val) => {
                              if (val) {
                                updateDocumentItem(doc.id, {
                                  status: val as DocumentChecklistStatus,
                                });
                              }
                            }}
                          >
                            <SelectTrigger aria-label={`Status for ${doc.title}`}>
                              <SelectValue>{meta.label}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ready">Ready</SelectItem>
                              <SelectItem value="needs_renewal">Needs renewal</SelectItem>
                              <SelectItem value="missing">Not ready</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="date"
                          value={doc.expiryDateIso ?? ""}
                          onChange={(e) =>
                            updateDocumentItem(doc.id, {
                              expiryDateIso: e.target.value || null,
                            })
                          }
                          aria-label={`Expiry date for ${doc.title}`}
                          className="h-9 w-40 font-mono text-xs"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={noteVal}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [doc.id]: e.target.value,
                              }))
                            }
                            onBlur={() => commitNote(doc.id, doc.note)}
                            placeholder="Add note..."
                            aria-label={`Note for ${doc.title}`}
                            className="h-9 min-w-44 text-xs"
                          />
                          {noteDirty ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label={`Save note for ${doc.title}`}
                              onClick={() => commitNote(doc.id, doc.note)}
                            >
                              <Check className="size-3.5" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </PageContainer>
  );
}
