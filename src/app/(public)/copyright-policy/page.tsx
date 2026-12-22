import type { Metadata } from "next";
import Link from "next/link";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export const metadata: Metadata = {
  title: "Copyright Policy — ExamAhead",
  description:
    "ExamAhead copyright policy, official attribution standards, and takedown procedure under the Indian Copyright Act, 1957.",
};

export default function CopyrightPolicyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Copyright Policy / કૉપિરાઇટ નીતિ
        </h1>
        <p className="type-meta text-muted-foreground">
          Last reviewed: 21 Dec 2026 · Indian Copyright Act, 1957 &amp; IT Rules, 2021
        </p>
      </div>

      <Frame>
        <FrameHeader>
          <FrameTitle>1. Respect for Government &amp; Third-Party Copyright</FrameTitle>
          <FrameDescription>
            Official links and factual summaries over full-text republication.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            ExamAhead respects the intellectual property and website policies of all Gujarat government recruiting authorities and third-party authors.
          </p>
          <p>
            Where an official portal restricts reproduction or PDF redistribution (such as GPSC&apos;s Copyright Policy), ExamAhead suppresses restricted automated ingestion and PDF rehosting, and directs users to the official portal via external hyperlinks with source attribution.
          </p>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>2. Notice &amp; Takedown Procedure</FrameTitle>
          <FrameDescription>
            Prompt review and emergency unpublish mechanism.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            If you are a copyright owner or authorized representative and believe that any summary, metadata, or link on ExamAhead infringes your rights or violates an official portal policy, submit a request through{" "}
            <Link href="/report-incorrect-information" className="font-medium text-primary underline">
              Copyright &amp; Content Removal Request
            </Link>.
          </p>
          <p>
            Verified removal requests are acted upon promptly via our emergency content-unpublish workflow, which immediately suppresses the disputed record from public access while preserving an internal audit trail.
          </p>
        </FramePanel>
      </Frame>
    </main>
  );
}
