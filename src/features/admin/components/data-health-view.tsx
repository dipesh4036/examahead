"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DataHealthSnapshot {
  configured: boolean;
  sources: {
    id: string;
    code: string;
    name: string;
    priority: number;
    lastSuccessAt: Date | string | null;
    lastStatus: string;
    consecutiveFailures: number;
  }[];
  recentRuns: {
    id: string;
    status: string;
    recordsDiscovered: number;
    recordsPublished: number;
    errorSummary: string | null;
    startedAt?: Date | string;
    source: { code: string; name: string };
  }[];
  pendingVerification: {
    id: string;
    title: string;
    adNumber: string;
    verificationState: string;
    sourceUrl?: string | null;
    pdfPageEvidence?: string | null;
    fieldEvidenceJson?: unknown;
    updatedAt?: Date | string;
    authority: { code: string };
  }[];
  failedExtractions?: {
    id: string;
    errorMessage?: string | null;
    attempts?: number;
  }[];
  openIssues?: {
    id: string;
    fieldName?: string | null;
    message?: string | null;
    severity?: string | null;
    recruitment?: { title: string; adNumber: string } | null;
  }[];
}

function formatIst(value: Date | string | null | undefined): string {
  if (!value) return "Never";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "Unknown";
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d)} IST`;
}

function sourceStatusBadge(status: string) {
  const norm = status.toLowerCase();
  if (norm === "healthy" || norm === "success" || norm === "succeeded") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3" aria-hidden="true" />
        <span>Succeeded</span>
      </Badge>
    );
  }
  if (norm === "failed" || norm === "error") {
    return (
      <Badge variant="danger">
        <AlertTriangle className="size-3" aria-hidden="true" />
        <span>Failed</span>
      </Badge>
    );
  }
  if (norm === "not_run" || norm === "unknown" || !norm) {
    return (
      <Badge variant="neutral">
        <Clock className="size-3" aria-hidden="true" />
        <span>Not run</span>
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <AlertTriangle className="size-3" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}

export function DataHealthView({ snapshot }: { snapshot: DataHealthSnapshot }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [actionBanner, setActionBanner] = React.useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmVerify, setConfirmVerify] = React.useState<
    DataHealthSnapshot["pendingVerification"][number] | null
  >(null);

  const failedExtractions = snapshot.failedExtractions ?? [];
  const openIssues = snapshot.openIssues ?? [];
  const healthySources = snapshot.sources.filter((s) =>
    ["healthy", "success", "succeeded"].includes(s.lastStatus.toLowerCase())
  ).length;

  const triggerAction = async (
    payload:
      | { action: "retry_source"; sourceCode: string }
      | {
          action: "verify_recruitment";
          recruitmentId: string;
          expectedUpdatedAt?: string;
        },
    key: string,
    successText: string
  ) => {
    if (busyId) return;
    setBusyId(key);
    setActionBanner(null);
    try {
      const res = await fetch("/api/admin/data-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setActionBanner({
          kind: "error",
          text: data.error ?? `Action failed (HTTP ${res.status}).`,
        });
        return;
      }
      setActionBanner({ kind: "success", text: successText });
      router.refresh();
    } catch {
      setActionBanner({
        kind: "error",
        text: "Network error while contacting admin API.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title="Data Health & Pipeline Monitoring"
        description="Admin-only workbench for Gujarat portal sync status, extraction failures, and evidence-backed verification."
      />

      {actionBanner ? (
        <div
          role={actionBanner.kind === "error" ? "alert" : "status"}
          className={
            actionBanner.kind === "error"
              ? "flex items-start gap-2 rounded-md border border-danger-foreground/25 bg-danger px-4 py-3 text-xs font-medium text-danger-foreground"
              : "flex items-start gap-2 rounded-md border border-success-foreground/25 bg-success px-4 py-3 text-xs font-medium text-success-foreground"
          }
        >
          {actionBanner.kind === "error" ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{actionBanner.text}</span>
        </div>
      ) : null}

      {!snapshot.configured ? (
        <EmptyState
          title="Database not configured"
          description="Database connection is not active in this environment. Live source health and verification queues require database configuration."
        />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-y-0">
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <span className="text-xs text-muted-foreground">Healthy Sources</span>
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {healthySources}/{snapshot.sources.length}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <span className="text-xs text-muted-foreground">Pending Review</span>
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {snapshot.pendingVerification.length}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <span className="text-xs text-muted-foreground">Failed Extractions</span>
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {failedExtractions.length}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <span className="text-xs text-muted-foreground">Open Issues</span>
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {openIssues.length}
              </span>
            </div>
          </div>

          {/* Sources */}
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Government Portal Sources (
              <span className="font-mono tabular-nums">{snapshot.sources.length}</span>)
            </h2>

            {snapshot.sources.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No data sources registered yet.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-3 md:hidden">
                  {snapshot.sources.map((src) => (
                    <div
                      key={src.id}
                      className="flex flex-col gap-2.5 rounded-lg border border-border bg-card p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {src.name}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            <span className="font-mono">{src.code}</span> · P
                            <span className="font-mono tabular-nums">{src.priority}</span>
                          </span>
                        </div>
                        {sourceStatusBadge(src.lastStatus)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Last sync: {formatIst(src.lastSuccessAt)}</span>
                        <span>
                          Failures:{" "}
                          <span className="font-mono tabular-nums">
                            {src.consecutiveFailures}
                          </span>
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-11 w-full"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                          triggerAction(
                            { action: "retry_source", sourceCode: src.code },
                            src.code,
                            `Sync completed for ${src.code}.`
                          )
                        }
                      >
                        <RefreshCw
                          className={
                            busyId === src.code
                              ? "size-3.5 animate-spin motion-reduce:animate-none"
                              : "size-3.5"
                          }
                          aria-hidden="true"
                        />
                        <span>{busyId === src.code ? "Syncing..." : "Retry sync"}</span>
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Source</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Success (IST)</TableHead>
                        <TableHead>Failures</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {snapshot.sources.map((src) => (
                        <TableRow key={src.id}>
                          <TableCell className="font-medium">
                            {src.name}{" "}
                            <span className="font-mono text-xs text-muted-foreground">
                              ({src.code})
                            </span>
                          </TableCell>
                          <TableCell className="font-mono">P{src.priority}</TableCell>
                          <TableCell>{sourceStatusBadge(src.lastStatus)}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                            {formatIst(src.lastSuccessAt)}
                          </TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {src.consecutiveFailures}
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={Boolean(busyId)}
                              onClick={() =>
                                triggerAction(
                                  { action: "retry_source", sourceCode: src.code },
                                  src.code,
                                  `Sync completed for ${src.code}.`
                                )
                              }
                            >
                              <RefreshCw
                                className={
                                  busyId === src.code
                                    ? "size-3.5 animate-spin motion-reduce:animate-none"
                                    : "size-3.5"
                                }
                                aria-hidden="true"
                              />
                              <span>{busyId === src.code ? "Syncing..." : "Retry"}</span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>

          {/* Pending Verification */}
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Pending Verification (
              <span className="font-mono tabular-nums">
                {snapshot.pendingVerification.length}
              </span>
              )
            </h2>
            {snapshot.pendingVerification.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No records currently awaiting verification.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Authority</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Advt. No.</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Review</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapshot.pendingVerification.map((rec) => {
                    const hasEvidence =
                      Boolean(rec.pdfPageEvidence?.trim()) ||
                      Boolean(
                        rec.fieldEvidenceJson &&
                          typeof rec.fieldEvidenceJson === "object" &&
                          !Array.isArray(rec.fieldEvidenceJson) &&
                          Object.keys(rec.fieldEvidenceJson).length > 0
                      );
                    return (
                    <TableRow key={rec.id}>
                      <TableCell className="font-mono text-xs">
                        {rec.authority.code}
                      </TableCell>
                      <TableCell className="max-w-md font-medium">{rec.title}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {rec.adNumber}
                      </TableCell>
                      <TableCell>
                        <Badge variant="warning">{rec.verificationState}</Badge>
                      </TableCell>
                      <TableCell>
                        {rec.sourceUrl ? (
                          <a
                            href={rec.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>{hasEvidence ? "Evidence" : "Official (no PDF)"}</span>
                            <ExternalLink className="size-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">Missing</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={Boolean(busyId) || !rec.sourceUrl || !hasEvidence}
                          onClick={() => setConfirmVerify(rec)}
                        >
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          <span>Verify</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </section>

          {/* Recent Sync Runs & Open Issues */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Recent Sync Runs (
                <span className="font-mono tabular-nums">{snapshot.recentRuns.length}</span>)
              </h2>
              {snapshot.recentRuns.length === 0 ? (
                <p className="text-xs text-muted-foreground">No sync runs recorded yet.</p>
              ) : (
                <div className="flex flex-col divide-y divide-border-subtle">
                  {snapshot.recentRuns.slice(0, 8).map((run) => (
                    <div
                      key={run.id}
                      className="flex flex-col gap-1 py-2.5 text-xs first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {run.source.name} ({run.source.code})
                        </span>
                        {sourceStatusBadge(run.status)}
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>
                          Discovered:{" "}
                          <span className="font-mono tabular-nums">
                            {run.recordsDiscovered}
                          </span>{" "}
                          · Published:{" "}
                          <span className="font-mono tabular-nums">
                            {run.recordsPublished}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatIst(run.startedAt)}
                        </span>
                      </div>
                      {run.errorSummary ? (
                        <p className="text-danger-foreground">{run.errorSummary}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Open Verification Issues (
                <span className="font-mono tabular-nums">{openIssues.length}</span>)
              </h2>
              {openIssues.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No open verification issues.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border-subtle">
                  {openIssues.slice(0, 8).map((issue) => (
                    <div
                      key={issue.id}
                      className="flex items-start gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
                    >
                      <ShieldAlert
                        className="mt-0.5 size-3.5 shrink-0 text-warning-foreground"
                        aria-hidden="true"
                      />
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">
                          {issue.recruitment?.title ?? "Recruitment record"}{" "}
                          {issue.fieldName ? `(${issue.fieldName})` : ""}
                        </span>
                        <span className="text-muted-foreground">
                          {issue.message ?? "Requires manual evidence check."}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Confirmation Dialog before VERIFIED */}
      <Dialog
        open={Boolean(confirmVerify)}
        onOpenChange={(open) => !open && setConfirmVerify(null)}
      >
        <DialogContent closeLabel="Cancel verification">
          {confirmVerify ? (
            <>
              <DialogHeader>
                <DialogTitle>Confirm Evidence Verification</DialogTitle>
                <DialogDescription>
                  Mark &ldquo;{confirmVerify.title}&rdquo; (Advt.{" "}
                  {confirmVerify.adNumber}) as VERIFIED after reviewing its official source notice?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Cancel</Button>} />
                <Button
                  type="button"
                  variant="default"
                  disabled={Boolean(busyId)}
                  onClick={() => {
                    const target = confirmVerify;
                    setConfirmVerify(null);
                    void triggerAction(
                      {
                        action: "verify_recruitment",
                        recruitmentId: target.id,
                        expectedUpdatedAt: target.updatedAt
                          ? new Date(target.updatedAt).toISOString()
                          : undefined,
                      },
                      target.id,
                      `Marked ${target.adNumber} as VERIFIED.`
                    );
                  }}
                >
                  Confirm Verify
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
