"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, UserPlus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { AuthSubmitButton } from "@/features/auth/components/auth-submit-button";

interface RegisterFormProps {
  googleConfigured: boolean;
  registrationEnabled: boolean;
  serverError?: string | null;
  action: (formData: FormData) => Promise<void>;
}

/**
 * Client registration form for `/register`.
 * Enforces explicit consent to Privacy Policy and Terms & Conditions,
 * handles fail-closed registration disabled state, and uses `AuthSubmitButton`.
 */
export function RegisterForm({
  googleConfigured,
  registrationEnabled,
  serverError,
  action,
}: RegisterFormProps) {
  const [consentChecked, setConsentChecked] = React.useState(false);
  const [consentError, setConsentError] = React.useState<string | null>(
    serverError === "consent_required"
      ? "Please accept the Privacy Policy and Terms & Conditions to continue. / આગળ વધવા માટે કૃપા કરીને ગોપનીયતા નીતિ અને શરતો સ્વીકારો."
      : null
  );

  const errorId = "register-consent-error";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (!consentChecked) {
      event.preventDefault();
      setConsentError(
        "Please accept the Privacy Policy and Terms & Conditions to create an account. / એકાઉન્ટ બનાવવા માટે કૃપા કરીને ગોપનીયતા નીતિ અને શરતો સ્વીકારો."
      );
    }
  }

  function handleConsentChange(event: React.ChangeEvent<HTMLInputElement>) {
    const checked = event.target.checked;
    setConsentChecked(checked);
    if (checked && consentError) {
      setConsentError(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {!registrationEnabled ? (
        <Alert variant="warning">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertTitle>New registration is currently paused</AlertTitle>
          <AlertDescription>
            Public sign-ups are temporarily unavailable. If you already have an
            ExamAhead account, you can{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline underline-offset-2"
            >
              sign in here
            </Link>
            .
          </AlertDescription>
        </Alert>
      ) : !googleConfigured ? (
        <Alert variant="warning">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertTitle>Google sign-up unavailable</AlertTitle>
          <AlertDescription>
            Account creation with Google is currently unavailable in this
            environment. Please try again later or browse public recruitments.
          </AlertDescription>
        </Alert>
      ) : (
        <form
          action={action}
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-4"
        >
          {serverError && serverError !== "consent_required" ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertTitle>Account creation could not be completed</AlertTitle>
              <AlertDescription>
                Authentication failed ({serverError}). Please try again or
                contact support if the issue persists.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-consent"
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground transition-colors hover:bg-muted/60"
            >
              <input
                id="register-consent"
                name="consent"
                type="checkbox"
                checked={consentChecked}
                onChange={handleConsentChange}
                aria-invalid={Boolean(consentError)}
                aria-describedby={consentError ? errorId : undefined}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
              <span className="min-w-0 leading-relaxed text-muted-foreground">
                I agree to the{" "}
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
                , and understand ExamAhead is an independent exam preparation
                platform.
              </span>
            </label>

            {consentError ? (
              <p
                id={errorId}
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {consentError}
              </p>
            ) : null}
          </div>

          <AuthSubmitButton
            label="Create account with Google / Google વડે એકાઉન્ટ બનાવો"
            pendingLabel="Creating account... / એકાઉન્ટ બની રહ્યું છે..."
            icon={<UserPlus className="size-4 shrink-0" aria-hidden="true" />}
          />
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">
          Already have an account? / પહેલેથી એકાઉન્ટ છે?
        </span>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in / સાઇન ઇન કરો
        </Link>
      </div>
    </div>
  );
}
