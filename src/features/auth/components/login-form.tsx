"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Switch } from "@/components/reui/switch";
import { signInWithGoogle } from "@/features/auth/actions";

interface LoginFormProps {
  callbackUrl: string;
  googleConfigured: boolean;
}

interface SubmitButtonProps {
  label: string;
  pendingLabel: string;
  disabled: boolean;
}

function SubmitButton({ label, pendingLabel, disabled }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

const COPY = {
  en: {
    language: "Language / ભાષા",
    signIn: "Continue with Google",
    signingIn: "Redirecting to Google…",
    helper:
      "Google provides your name and email for authentication. Public browsing does not require an account.",
    unavailable:
      "Google sign-in is not configured on this deployment. Please try again later or browse public pages.",
    pending: "Signing in / સાઇન ઇન થઈ રહ્યું છે…",
  },
  gu: {
    language: "ભાષા / Language",
    signIn: "Google થી ચાલુ રાખો",
    signingIn: "Google પર રીડાયરેક્ટ થઈ રહ્યું છે…",
    helper:
      "પ્રમાણીકરણ માટે Google તમારું નામ અને ઇમેઇલ આપે છે. જાહેર માહિતી જોવા ખાતું જરૂરી નથી.",
    unavailable:
      "આ ડિપ્લોયમેન્ટ પર Google સાઇન ઇન ગોઠવેલું નથી. પછી ફરીથી પ્રયાસ કરો અથવા જાહેર પૃષ્ઠો જુઓ.",
    pending: "Signing in / સાઇન ઇન થઈ રહ્યું છે…",
  },
} as const;

export function LoginForm({ callbackUrl, googleConfigured }: LoginFormProps) {
  const [gujarati, setGujarati] = React.useState(false);
  const t = gujarati ? COPY.gu : COPY.en;

  return (
    <form
      action={signInWithGoogle.bind(null, callbackUrl)}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="type-meta text-muted-foreground">{t.language}</span>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 type-body font-medium text-foreground">
          <span>ગુજરાતી</span>
          <Switch
            checked={gujarati}
            onCheckedChange={setGujarati}
            aria-label="Show Gujarati labels / ગુજરાતી લેબલ બતાવો"
          />
        </label>
      </div>

      <SubmitButton
        label={t.signIn}
        pendingLabel={t.pending}
        disabled={!googleConfigured}
      />

      <p
        role={googleConfigured ? undefined : "status"}
        className="type-meta text-muted-foreground"
      >
        {googleConfigured ? t.helper : t.unavailable}
      </p>
    </form>
  );
}
