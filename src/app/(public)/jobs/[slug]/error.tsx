"use client";

import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";

export default function JobDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <h1 className="type-page-heading text-foreground">Unable to load recruitment</h1>
      <Frame>
        <FramePanel className="flex flex-col gap-4">
          <Alert variant="destructive">
            <AlertTitle>Temporary loading failure</AlertTitle>
            <AlertDescription>
              We could not load this recruitment right now. Please try again.
            </AlertDescription>
          </Alert>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Retry
            </button>
            <Link
              href="/jobs"
              className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground hover:bg-hover"
            >
              Back to Recruitments
            </Link>
          </div>
        </FramePanel>
      </Frame>
    </main>
  );
}
