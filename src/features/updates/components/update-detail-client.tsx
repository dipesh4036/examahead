"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, Share2 } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type { RecruitmentUpdate } from "@/features/updates/types";

function getSafeReturnHref(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/updates";
  return raw;
}

export function UpdateDetailClient({ update }: { update: RecruitmentUpdate }) {
  const searchParams = useSearchParams();
  const returnHref = getSafeReturnHref(searchParams.get("returnTo"));
  const [copied, setCopied] = React.useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: update.title, url });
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div>
        <Link
          href={returnHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Updates</span>
        </Link>
      </div>

      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{update.typeLabel}</Badge>
            <span className="type-caption font-medium text-muted-foreground">
              {update.authorityFull}
              {update.adNumber ? ` · Advt. ${update.adNumber}` : ""}
            </span>
          </div>
          <FrameTitle className="pt-1 text-lg break-words">
            {update.title}
          </FrameTitle>
          {update.titleGu && update.titleGu !== update.title ? (
            <FrameDescription className="break-words">
              {update.titleGu}
            </FrameDescription>
          ) : null}
        </FrameHeader>

        <FramePanel className="flex flex-col gap-4">
          <dl className="grid gap-3 border-b border-border pb-4 sm:grid-cols-2">
            <div>
              <dt className="type-caption text-muted-foreground">Published Date</dt>
              <dd className="type-body font-medium tabular-nums">
                {update.publishedLabel}
              </dd>
            </div>
            <div>
              <dt className="type-caption text-muted-foreground">Authority</dt>
              <dd className="type-body font-medium">{update.authorityFull}</dd>
            </div>
            {update.adNumber ? (
              <div>
                <dt className="type-caption text-muted-foreground">Advertisement No.</dt>
                <dd className="type-body font-medium tabular-nums">
                  {update.adNumber}
                </dd>
              </div>
            ) : null}
            {update.recruitmentTitle ? (
              <div>
                <dt className="type-caption text-muted-foreground">Related Recruitment</dt>
                <dd className="type-body font-medium">
                  {update.recruitmentSlug ? (
                    <Link
                      href={`/jobs/${update.recruitmentSlug}`}
                      className="text-primary hover:underline"
                    >
                      {update.recruitmentTitle}
                    </Link>
                  ) : (
                    update.recruitmentTitle
                  )}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="flex flex-col gap-2">
            <h2 className="type-meta font-semibold text-foreground">Summary</h2>
            <p className="type-body leading-relaxed text-foreground">
              {update.shortDescription}
            </p>
            {update.shortDescriptionGu &&
            update.shortDescriptionGu !== update.shortDescription ? (
              <p className="type-body leading-relaxed text-muted-foreground">
                {update.shortDescriptionGu}
              </p>
            ) : null}
          </div>

          {update.corrigendumChanges && update.corrigendumChanges.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <h2 className="type-meta font-semibold text-foreground">
                Reported Corrections
              </h2>
              <ul className="divide-y divide-border rounded-md border border-border">
                {update.corrigendumChanges.map((diff, idx) => (
                  <li key={`${diff.field}-${idx}`} className="p-3 type-body">
                    <div className="font-medium text-foreground">{diff.field}</div>
                    <div className="type-caption text-muted-foreground">
                      Previous: {diff.oldValue ?? "Not specified"} → Updated:{" "}
                      {diff.newValue ?? "Check official notice"}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {update.sourceUrl ? (
              <a
                href={update.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:opacity-95"
              >
                <span>Open Official Source</span>
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            ) : null}

            {update.recruitmentSlug ? (
              <Link
                href={`/jobs/${update.recruitmentSlug}`}
                className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover"
              >
                View Related Recruitment
              </Link>
            ) : null}

            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-primary" aria-hidden="true" />
                  <span>Copied link</span>
                </>
              ) : (
                <>
                  <Share2 className="size-4" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          <p className="border-t border-border pt-3 type-caption text-muted-foreground">
            ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying.
          </p>
        </FramePanel>
      </Frame>
    </div>
  );
}
