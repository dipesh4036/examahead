"use client";

import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";

export default function UpdateError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Alert variant="destructive">
        <AlertTitle>Unable to load update details</AlertTitle>
        <AlertDescription>
          Please try again or return to the updates feed.
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground"
        >
          Retry
        </button>
        <Link
          href="/updates"
          className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground"
        >
          Back to Updates
        </Link>
      </div>
    </main>
  );
}
