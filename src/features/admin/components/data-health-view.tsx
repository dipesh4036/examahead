"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    lastSuccessAt: Date | null;
    lastStatus: string;
    consecutiveFailures: number;
  }[];
  recentRuns: {
    id: string;
    status: string;
    recordsDiscovered: number;
    recordsPublished: number;
    errorSummary: string | null;
    source: { code: string; name: string };
  }[];
  pendingVerification: {
    id: string;
    title: string;
    adNumber: string;
    verificationState: string;
    authority: { code: string };
  }[];
}

export function DataHealthView({ snapshot }: { snapshot: DataHealthSnapshot }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const triggerAction = async (
    payload:
      | { action: "retry_source"; sourceCode: string }
      | { action: "verify_recruitment"; recruitmentId: string },
    key: string
  ) => {
    setBusyId(key);
    try {
      await fetch("/api/admin/data-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title="Data Health & Pipeline Monitoring"
        description="Admin-only view for Gujarat portal sync status, extraction queues, and verification approvals."
      />

      {!snapshot.configured ? (
        <EmptyState
          title="Database not configured"
          description="Set DATABASE_URL and DIRECT_URL and run Prisma migrations to monitor live source runs."
        />
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Government Portal Sources ({snapshot.sources.length})
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Source</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Failures</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshot.sources.map((src) => (
                  <TableRow key={src.id}>
                    <TableCell className="font-medium">
                      {src.name} ({src.code})
                    </TableCell>
                    <TableCell className="font-mono">P{src.priority}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          src.lastStatus === "healthy" ? "success" : "warning"
                        }
                      >
                        {src.lastStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">
                      {src.consecutiveFailures}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === src.code}
                        onClick={() =>
                          triggerAction(
                            { action: "retry_source", sourceCode: src.code },
                            src.code
                          )
                        }
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Pending Verification ({snapshot.pendingVerification.length})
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
                    <TableHead>Approve</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapshot.pendingVerification.map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell>{rec.authority.code}</TableCell>
                      <TableCell className="font-medium">{rec.title}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {rec.adNumber}
                      </TableCell>
                      <TableCell>
                        <Badge variant="warning">{rec.verificationState}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === rec.id}
                          onClick={() =>
                            triggerAction(
                              {
                                action: "verify_recruitment",
                                recruitmentId: rec.id,
                              },
                              rec.id
                            )
                          }
                        >
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          <span>Verify</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </>
      )}
    </PageContainer>
  );
}
