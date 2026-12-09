"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Badge } from "@/components/ui/badge";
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

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "દસ્તાવેજ ચેકલિસ્ટ" : "Document Checklist"}
        description="Manually track certificate readiness and applicable expiry dates. No document uploads."
        actions={<Badge variant="brass">P1 Preview · Local</Badge>}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-brass-text" aria-hidden="true" />
        <span>
          Certificate validity periods (such as EWS or Non-Creamy Layer financial-year cut-offs) vary by advertisement. ExamAhead does not assume universal validity dates or store file uploads.
        </span>
      </div>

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
                <TableCell className="max-w-xs text-xs text-muted-foreground">
                  {doc.note}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </PageContainer>
  );
}
