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
  title: "Contact & Grievance Officer — ExamAhead",
  description:
    "Contact information and Grievance Officer details for ExamAhead under the IT Rules, 2021 and DPDP Act, 2023.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Contact &amp; Grievance Officer / સંપર્ક
        </h1>
        <p className="type-meta text-muted-foreground">
          IT (Intermediary Guidelines) Rules, 2021 &amp; DPDP Act, 2023
        </p>
      </div>

      <Alert variant="warning">
        <AlertTitle>Owner Information Pending Before Public Launch</AlertTitle>
        <AlertDescription>
          Under Indian law, the platform owner must publish a real India-based Grievance Officer name, functional contact email, and physical correspondence address before public deployment. Placeholder values are intentionally omitted rather than fabricated.
        </AlertDescription>
      </Alert>

      <Frame>
        <FrameHeader>
          <FrameTitle>Grievance Redressal &amp; Compliance Channels</FrameTitle>
          <FrameDescription>
            Standard response timelines under IT Rules, 2021: acknowledgment within 24 hours, resolution within 15 days.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="type-caption text-muted-foreground">Grievance Officer Name</dt>
              <dd className="font-medium">[Owner Action Required]</dd>
            </div>
            <div>
              <dt className="type-caption text-muted-foreground">Official Grievance Email</dt>
              <dd className="font-medium">[Owner Action Required]</dd>
            </div>
            <div>
              <dt className="type-caption text-muted-foreground">Registered Address</dt>
              <dd className="font-medium">[Owner Action Required — Gujarat, India]</dd>
            </div>
            <div>
              <dt className="type-caption text-muted-foreground">Online Submission Form</dt>
              <dd>
                <Link
                  href="/report-incorrect-information"
                  className="font-medium text-primary underline"
                >
                  Submit a correction, copyright, or privacy request
                </Link>
              </dd>
            </div>
          </dl>
        </FramePanel>
      </Frame>
    </main>
  );
}
