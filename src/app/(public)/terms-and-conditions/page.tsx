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
  title: "Terms & Conditions — ExamAhead",
  description:
    "Terms of use for ExamAhead, an independent Gujarat government recruitment information platform.",
};

export default function TermsAndConditionsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Terms &amp; Conditions / નિયમો અને શરતો
        </h1>
        <p className="type-meta text-muted-foreground">
          Last reviewed: 21 Dec 2026 · Governed by the laws of India
        </p>
      </div>

      <Frame>
        <FrameHeader>
          <FrameTitle>1. Independent Informational Service</FrameTitle>
          <FrameDescription>
            No government affiliation and no guarantee of selection.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying.
          </p>
          <p>
            Recruitment summaries, dates, eligibility checks, and deadlines are provided strictly for informational convenience. Official government notifications and corrigenda always supersede any summary displayed on ExamAhead.
          </p>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>2. Acceptable Use</FrameTitle>
          <FrameDescription>
            Permitted personal and educational use.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Do not attempt automated scraping, rate-limit circumvention, or unauthorized API access.</li>
            <li>Do not submit false, defamatory, or infringing content or spam through reporting forms.</li>
            <li>Account holders are responsible for keeping their Google OAuth credentials secure.</li>
          </ul>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>3. Limitation of Liability &amp; Governing Law</FrameTitle>
          <FrameDescription>
            Jurisdiction and dispute resolution.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            ExamAhead is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of completeness or uninterrupted availability. ExamAhead is not liable for missed application deadlines, external portal outages, or third-party notification changes.
          </p>
          <p>
            These terms are governed by the laws of India. To report an error or request removal, visit{" "}
            <Link href="/report-incorrect-information" className="font-medium text-primary underline">
              Report Incorrect Information
            </Link>.
          </p>
        </FramePanel>
      </Frame>
    </main>
  );
}
