import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export const metadata: Metadata = {
  title: "Disclaimer — ExamAhead",
  description:
    "Official independence disclaimer and verification notice for ExamAhead users.",
};

export default function DisclaimerPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Disclaimer / અસ્વીકરણ
        </h1>
        <p className="type-meta text-muted-foreground">
          State Emblem of India (Prohibition of Improper Use) Act, 2005 Compliance
        </p>
      </div>

      <Alert variant="warning">
        <AlertTitle>Not a Government Website</AlertTitle>
        <AlertDescription>
          ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying.
        </AlertDescription>
      </Alert>

      <Frame>
        <FrameHeader>
          <FrameTitle>Official Verification &amp; External Links</FrameTitle>
          <FrameDescription>
            Always rely on the official recruiting authority&apos;s website.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            ExamAhead does not use the State Emblem of India, Gujarat Government seals, or official department logos. All board names (such as GPSC, GSSSB, GPSSB, OJAS, High Court of Gujarat) are referenced solely for factual identification.
          </p>
          <p>
            External links direct users to official government portals for submitting applications and downloading official notifications. ExamAhead does not accept job applications or application fees.
          </p>
          <p>
            If you notice any inaccurate date, vacancy count, eligibility rule, or broken link, please notify us immediately via{" "}
            <Link href="/report-incorrect-information" className="font-medium text-primary underline">
              Report Incorrect Information
            </Link>.
          </p>
        </FramePanel>
      </Frame>
    </main>
  );
}
