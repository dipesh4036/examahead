"use client";

import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

const CATEGORIES = [
  { value: "INCORRECT_INFO", label: "Incorrect recruitment information / ખોટી માહિતી" },
  { value: "INCORRECT_ELIGIBILITY_OR_DATES", label: "Incorrect eligibility or dates / પાત્રતા અથવા તારીખ ભૂલ" },
  { value: "COPYRIGHT_COMPLAINT", label: "Copyright complaint / કૉપિરાઇટ ફરિયાદ" },
  { value: "CONTENT_REMOVAL", label: "Content removal request / સામગ્રી દૂર કરવાની વિનંતી" },
  { value: "PRIVACY_COMPLAINT", label: "Privacy complaint or data request / ગોપનીયતા ફરિયાદ" },
  { value: "BROKEN_OFFICIAL_LINK", label: "Broken official link / તૂટેલી સત્તાવાર લિંક" },
] as const;

interface ReportIssueFormProps {
  initialSlug?: string;
}

export function ReportIssueForm({ initialSlug = "" }: ReportIssueFormProps) {
  const [category, setCategory] = React.useState<string>(CATEGORIES[0].value);
  const [recruitmentSlug, setRecruitmentSlug] = React.useState(initialSlug);
  const [targetUrl, setTargetUrl] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successRef, setSuccessRef] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessRef(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          recruitmentSlug,
          targetUrl,
          description,
          contactEmail,
          website,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Unable to submit your request.");
        return;
      }
      setSuccessRef(data.referenceId ?? "RECEIVED");
      setDescription("");
      setTargetUrl("");
    } catch {
      setErrorMsg("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Submit a Correction, Copyright, or Privacy Request</FrameTitle>
        <FrameDescription>
          Complainant details are kept confidential and never published.
        </FrameDescription>
      </FrameHeader>
      <FramePanel>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errorMsg ? (
            <Alert variant="destructive">
              <AlertTitle>Submission Failed</AlertTitle>
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          ) : null}

          {successRef ? (
            <Alert variant="success">
              <AlertTitle>Request Logged ({successRef})</AlertTitle>
              <AlertDescription>
                Thank you. Our review team will verify this against official notifications or process your removal/privacy request.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-category" className="type-meta font-medium text-foreground">
              Request Type
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 w-full rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-slug" className="type-meta font-medium text-foreground">
                Recruitment Slug (optional)
              </label>
              <input
                id="report-slug"
                type="text"
                value={recruitmentSlug}
                onChange={(e) => setRecruitmentSlug(e.target.value)}
                placeholder="e.g. gpsc-assistant-engineer-civil"
                className="min-h-11 w-full rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-url" className="type-meta font-medium text-foreground">
                Affected Page or Official URL (optional)
              </label>
              <input
                id="report-url"
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-11 w-full rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-description" className="type-meta font-medium text-foreground">
              Details / Issue Description (minimum 15 characters)
            </label>
            <textarea
              id="report-description"
              required
              minLength={15}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the incorrect field, broken link, copyright concern, or privacy request..."
              className="w-full rounded-md border border-input bg-card p-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-email" className="type-meta font-medium text-foreground">
              Your Contact Email (optional, kept private)
            </label>
            <input
              id="report-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-11 w-full rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>

          {/* Honeypot anti-spam trap */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="report-website">Website</label>
            <input
              id="report-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 type-body font-medium text-primary-foreground transition-colors hover:opacity-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </FramePanel>
    </Frame>
  );
}
