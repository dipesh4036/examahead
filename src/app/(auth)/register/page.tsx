import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { signIn } from "@/auth";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getOptionalSessionUser } from "@/lib/dal";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";

export const metadata: Metadata = {
  title: "Create Account",
  robots: { index: false, follow: false },
};

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const user = await getOptionalSessionUser();

  if (user?.onboardingCompleted) {
    redirect("/dashboard");
  }
  if (user && !user.onboardingCompleted) {
    redirect("/onboarding");
  }

  const googleConfigured = isGoogleOAuthConfigured();
  const registrationEnabled =
    getProductionFeatureControls().publicRegistrationEnabled;

  async function handleGoogleRegister(formData: FormData) {
    "use server";
    if (formData.get("consent") !== "on") {
      redirect("/register?error=consent_required");
    }
    await signIn("google", { redirectTo: "/onboarding" });
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
        <span>Back to ExamAhead / હોમ પર જાઓ</span>
      </Link>

      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="primary-light">ExamAhead</Badge>
            <Badge variant="outline">New Account</Badge>
          </div>
          <FrameTitle>Create your ExamAhead account</FrameTitle>
          <FrameDescription>
            Set up your Gujarat exam tracker, saved recruitments, and syllabus
            progress in one place. / નવું એકાઉન્ટ બનાવો અને પરીક્ષાની તૈયારી
            ટ્રેક કરો.
          </FrameDescription>
        </FrameHeader>

        <FramePanel>
          <RegisterForm
            googleConfigured={googleConfigured}
            registrationEnabled={registrationEnabled}
            serverError={sp.error ?? null}
            action={handleGoogleRegister}
          />
        </FramePanel>

        <FrameFooter>
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="min-w-0 leading-relaxed break-words">
              ExamAhead is an independent educational information platform. It is
              not affiliated with, endorsed by, or operated by any government
              authority. Review our{" "}
              <Link
                href="/privacy-policy"
                className="font-medium text-primary underline underline-offset-2"
              >
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/terms-and-conditions"
                className="font-medium text-primary underline underline-offset-2"
              >
                Terms &amp; Conditions
              </Link>
              .
            </p>
          </div>
        </FrameFooter>
      </Frame>
    </main>
  );
}

export default function RegisterPage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
          <Frame>
            <FramePanel className="h-72 animate-pulse motion-reduce:animate-none" />
          </Frame>
        </main>
      }
    >
      <RegisterContent searchParams={props.searchParams} />
    </React.Suspense>
  );
}
