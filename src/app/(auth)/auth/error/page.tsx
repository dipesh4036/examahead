import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Auth Error",
  robots: { index: false, follow: false },
};

export default function AuthErrorPage() {
  return <main>Authentication Error</main>;
}
