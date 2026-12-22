"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { sanitizeCallbackUrl } from "@/lib/security";
import { normalizeAuthErrorCode } from "@/features/auth/error-messages";

export async function signInWithGoogle(callbackUrl?: string | null) {
  const safeCallbackUrl = sanitizeCallbackUrl(callbackUrl, "/dashboard");

  try {
    await signIn("google", { redirectTo: safeCallbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      const code = normalizeAuthErrorCode(error.type);
      redirect(`/auth/error?error=${encodeURIComponent(code)}`);
    }
    throw error;
  }
}
