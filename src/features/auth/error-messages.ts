export type AuthErrorVariant = "destructive" | "warning" | "info";

export interface AuthErrorCopy {
  title: string;
  titleGu: string;
  description: string;
  descriptionGu: string;
  variant: AuthErrorVariant;
}

const AUTH_ERROR_COPY: Record<string, AuthErrorCopy> = {
  expired: {
    title: "Session expired. Please sign in again.",
    titleGu: "સત્રની મુદત પૂરી થઈ ગઈ છે. કૃપા કરીને ફરીથી સાઇન ઇન કરો.",
    description:
      "Your previous session ended for security. Sign in again to continue where you left off.",
    descriptionGu:
      "સુરક્ષા માટે તમારું અગાઉનું સત્ર સમાપ્ત થઈ ગયું છે. ચાલુ રાખવા ફરીથી સાઇન ઇન કરો.",
    variant: "warning",
  },
  Configuration: {
    title: "Sign-in is temporarily unavailable.",
    titleGu: "સાઇન ઇન હાલમાં ઉપલબ્ધ નથી.",
    description:
      "Authentication is not configured correctly on the server. Please try again later.",
    descriptionGu:
      "સર્વર પર પ્રમાણીકરણ યોગ્ય રીતે ગોઠવેલું નથી. કૃપા કરીને પછી ફરીથી પ્રયાસ કરો.",
    variant: "destructive",
  },
  AccessDenied: {
    title: "Access denied.",
    titleGu: "ઍક્સેસ નકારી શકાઈ છે.",
    description:
      "You do not have permission to access this account or page. Try another Google account.",
    descriptionGu:
      "આ ખાતું અથવા પૃષ્ઠ ઍક્સેસ કરવાની પરવાનગી તમને નથી. બીજું Google ખાતું અજમાવો.",
    variant: "destructive",
  },
  Verification: {
    title: "Sign-in link expired or already used.",
    titleGu: "સાઇન ઇન લિંકની મુદત પૂરી થઈ ગઈ છે અથવા તે વપરાઈ ગઈ છે.",
    description:
      "The verification link is no longer valid. Please start a fresh sign-in.",
    descriptionGu:
      "ચકાસણી લિંક હવે માન્ય નથી. કૃપા કરીને નવેસરથી સાઇન ઇન કરો.",
    variant: "warning",
  },
  OAuthCallback: {
    title: "Google sign-in could not be completed.",
    titleGu: "Google સાઇન ઇન પૂર્ણ થઈ શક્યું નથી.",
    description:
      "Google did not complete the sign-in request. Please try again.",
    descriptionGu:
      "Google દ્વારા સાઇન ઇન વિનંતી પૂર્ણ થઈ નથી. કૃપા કરીને ફરીથી પ્રયાસ કરો.",
    variant: "destructive",
  },
  OAuthAccountNotLinked: {
    title: "Account already linked to another sign-in method.",
    titleGu: "આ ખાતું બીજી સાઇન ઇન પદ્ધતિથી જોડાયેલું છે.",
    description:
      "This email is associated with a different sign-in method. Please use that method or contact support.",
    descriptionGu:
      "આ ઇમેઇલ બીજી સાઇન ઇન પદ્ધતિથી જોડાયેલો છે. તે પદ્ધતિ વાપરો અથવા સપોર્ટનો સંપર્ક કરો.",
    variant: "warning",
  },
  SessionRequired: {
    title: "Sign-in required.",
    titleGu: "સાઇન ઇન જરૂરી છે.",
    description:
      "This page requires an active session. Please sign in to continue.",
    descriptionGu:
      "આ પૃષ્ઠ માટે સક્રિય સત્ર જરૂરી છે. ચાલુ રાખવા સાઇન ઇન કરો.",
    variant: "info",
  },
  RegistrationDisabled: {
    title: "New account registration is disabled.",
    titleGu: "નવા ખાતાની નોંધણી બંધ છે.",
    description:
      "Only existing accounts can sign in right now. You can still browse public exam and recruitment information without an account.",
    descriptionGu:
      "હાલમાં ફક્ત હયાત ખાતાઓ જ સાઇન ઇન કરી શકે છે. ખાતા વગર તમે જાહેર પરીક્ષા અને ભરતીની માહિતી જોઈ શકો છો.",
    variant: "warning",
  },
  default: {
    title: "Sign-in failed.",
    titleGu: "સાઇન ઇન નિષ્ફળ ગયું છે.",
    description:
      "Something went wrong while signing in. Please try again, or continue browsing public pages.",
    descriptionGu:
      "સાઇન ઇન દરમિયાન કોઈ ભૂલ થઈ છે. કૃપા કરીને ફરીથી પ્રયાસ કરો અથવા જાહેર પૃષ્ઠો જુઓ.",
    variant: "destructive",
  },
};

/**
 * Normalizes Auth.js error codes (including AuthError.type values) to the
 * documented error page codes without exposing raw internal error details.
 */
export function normalizeAuthErrorCode(
  raw: string | null | undefined
): keyof typeof AUTH_ERROR_COPY {
  if (!raw || typeof raw !== "string") return "default";
  const code = raw.trim();
  if (code === "expired") return "expired";
  if (code in AUTH_ERROR_COPY) return code;
  if (code === "OAuthCallbackError" || code.startsWith("OAuth")) {
    return "OAuthCallback";
  }
  if (code.toLowerCase().includes("configuration")) return "Configuration";
  if (code.toLowerCase().includes("accessdenied")) return "AccessDenied";
  return "default";
}

export function getAuthErrorCopy(
  raw: string | null | undefined
): AuthErrorCopy {
  return AUTH_ERROR_COPY[normalizeAuthErrorCode(raw)];
}
