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
  title: "Privacy Policy — ExamAhead",
  description:
    "How ExamAhead collects, uses, retains, exports, and deletes personal data under India's DPDP Act, 2023 and IT Rules.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Privacy Policy / ગોપનીયતા નીતિ
        </h1>
        <p className="type-meta text-muted-foreground">
          Last reviewed: 21 Dec 2026 · Digital Personal Data Protection Act, 2023 &amp; IT Act, 2000
        </p>
      </div>

      <Alert variant="info">
        <AlertTitle>Owner Details Required Before Public Launch</AlertTitle>
        <AlertDescription>
          Data Fiduciary legal entity name, registered address, and Grievance Officer contact email must be populated by the platform owner prior to public production launch.
        </AlertDescription>
      </Alert>

      <Frame>
        <FrameHeader>
          <FrameTitle>1. Personal Data We Collect &amp; Purpose</FrameTitle>
          <FrameDescription>
            Data minimization — only information necessary for your requested features.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            <strong>Public browsing:</strong> You can browse public recruitment summaries, exam dates, and official links without creating an account or submitting personal data.
          </p>
          <p>
            <strong>Google OAuth Sign-In:</strong> If you choose to sign in, Google provides your name, email address, and profile image strictly for account authentication and session management.
          </p>
          <p>
            <strong>Optional Candidate Profile:</strong> If you complete onboarding, we collect your name, date of birth, gender, reservation category, Gujarat domicile status, educational qualifications, and exam preferences strictly to compute local eligibility guidance and manage your saved jobs and applications.
          </p>
          <p>
            <strong>Web Push Subscriptions (Opt-In Only):</strong> If you explicitly opt in to browser notifications, we store your browser push endpoint, encryption keys (<code>p256dh</code>, <code>auth</code>), selected boards, alert categories, and preferred language (English or Gujarati). Notification payloads never contain sensitive personal data and can be unsubscribed anytime.
          </p>
          <p>
            <strong>Technical &amp; Security Logs:</strong> Server logs record hashed IP identifiers for distributed rate limiting, abuse prevention, and security monitoring. Personal identifiers are redacted from structured application logs.
          </p>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>2. Children&apos;s Data Safeguard (Under 18)</FrameTitle>
          <FrameDescription>
            DPDP Act, 2023 Section 9 compliance.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            Account onboarding and personal profile creation are restricted to individuals aged 18 years or older unless verifiable parental consent is established. Profiles indicating an age under 18 are rejected at validation.
          </p>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>3. Retention, Export, Consent Withdrawal &amp; Deletion</FrameTitle>
          <FrameDescription>
            Your rights as a Data Principal.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Access &amp; Export:</strong> Authenticated users can download a JSON copy of their stored personal data via <code>/api/profile/export</code>.
            </li>
            <li>
              <strong>Correction:</strong> You may update your profile details anytime via <code>/me/profile</code> or <code>PATCH /api/profile</code>.
            </li>
            <li>
              <strong>Consent Withdrawal:</strong> You can withdraw eligibility processing consent via <code>POST /api/profile/consent</code>, which deletes optional profile attributes and disables personalization.
            </li>
            <li>
              <strong>Account Erasure:</strong> You can permanently delete your account, active sessions, and associated workspace records via <code>DELETE /api/profile</code>.
            </li>
            <li>
              <strong>Retention:</strong> Active account data is retained until you withdraw consent or delete your account. Security rate-limit buckets expire automatically after their short window.
            </li>
          </ul>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>4. Third-Party Processors</FrameTitle>
          <FrameDescription>
            External infrastructure and authentication providers.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3 type-body text-foreground">
          <p>
            ExamAhead uses Google OAuth (authentication), Vercel (hosting), Neon PostgreSQL (database), and GitHub Actions (CI/CD). Personal candidate profile data is never sent to external AI models (Google Gemini) or sold to third parties.
          </p>
          <p>
            For privacy complaints or data requests, use{" "}
            <Link href="/report-incorrect-information" className="font-medium text-primary underline">
              Report Incorrect Information / Privacy Request
            </Link>{" "}
            or review{" "}
            <Link href="/contact" className="font-medium text-primary underline">
              Contact &amp; Grievance Officer
            </Link>.
          </p>
        </FramePanel>
      </Frame>
    </main>
  );
}
