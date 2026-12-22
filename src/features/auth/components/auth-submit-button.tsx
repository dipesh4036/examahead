"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Loader2, LogIn } from "lucide-react";

interface AuthSubmitButtonProps {
  label: string;
  pendingLabel?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

/**
 * Client submit button for Google OAuth server-action forms.
 * Uses `useFormStatus` from `react-dom` to show a spinner and prevent double submits.
 */
export function AuthSubmitButton({
  label,
  pendingLabel = "Connecting to Google...",
  disabled = false,
  icon,
}: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;

  return (
    <button
      type="submit"
      disabled={isDisabled}
      aria-busy={pending}
      className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
    >
      {pending ? (
        <Loader2
          className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        (icon ?? <LogIn className="size-4 shrink-0" aria-hidden="true" />)
      )}
      <span>{pending ? pendingLabel : label}</span>
    </button>
  );
}
