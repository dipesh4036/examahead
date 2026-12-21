"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RecruitmentDetailPanel } from "@/features/dashboard/components/recruitment-detail-panel";
import type { Recruitment } from "@/features/jobs/types";

interface JobDetailPageClientProps {
  recruitment: Recruitment;
  initialSaved: boolean;
  isAuthenticated: boolean;
}

function getSafeReturnHref(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/jobs";
  return raw;
}

export function JobDetailPageClient({
  recruitment,
  initialSaved,
  isAuthenticated,
}: JobDetailPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isSaved, setIsSaved] = React.useState(initialSaved);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const returnHref = getSafeReturnHref(searchParams.get("returnTo"));

  const handleToggleSave = async (recruitmentId: string) => {
    if (!isAuthenticated) {
      const current = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      router.push(`/login?callbackUrl=${encodeURIComponent(current)}`);
      return;
    }
    if (isSaving) return;

    setIsSaving(true);
    setSaveError(null);
    const prev = isSaved;
    setIsSaved(!prev);

    try {
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "job", resourceId: recruitmentId }),
      });
      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? "Please sign in to save recruitments."
            : "Failed to save recruitment."
        );
      }
      const data = (await res.json()) as { saved: boolean };
      setIsSaved(data.saved);
    } catch (err) {
      setIsSaved(prev);
      setSaveError((err as Error).message || "Unable to save recruitment.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: recruitment.title, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={returnHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Recruitments</span>
        </Link>
      </div>

      <h1 className="sr-only">{recruitment.title}</h1>

      <RecruitmentDetailPanel
        recruitment={recruitment}
        loading={false}
        error={null}
        onRetry={() => router.refresh()}
        isSaved={isSaved}
        isSaving={isSaving}
        saveError={saveError}
        onToggleSave={handleToggleSave}
        onDismissSaveError={() => setSaveError(null)}
        hideViewFullDetails
        fullPageMode
        onShare={() => void handleShare()}
        copied={copied}
      />
    </main>
  );
}
