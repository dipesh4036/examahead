import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { AuthErrorView } from "@/features/auth/components/auth-error-view";

export const metadata: Metadata = {
  title: "Authentication Error",
};

const RECOGNIZED_ERRORS = new Set([
  "Configuration",
  "AccessDenied",
  "Verification",
  "SessionRequired",
]);

async function AuthErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const raw = params.error ?? "Default";
  const safeCategory = RECOGNIZED_ERRORS.has(raw) ? raw : "Default";
  return <AuthErrorView errorCategory={safeCategory} />;
}

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState className="m-8" />}>
      <AuthErrorContent searchParams={searchParams} />
    </React.Suspense>
  );
}
