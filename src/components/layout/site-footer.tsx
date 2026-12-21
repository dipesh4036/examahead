import Link from "next/link";

export const EXAMAHEAD_INDEPENDENCE_DISCLAIMER =
  "ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying.";

const LEGAL_LINKS = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-and-conditions", label: "Terms & Conditions" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/copyright-policy", label: "Copyright Policy" },
  { href: "/contact", label: "Contact" },
  { href: "/report-incorrect-information", label: "Report Incorrect Information" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card px-3 py-5 pb-24 md:px-6 md:pb-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
        <p className="type-caption leading-relaxed text-muted-foreground">
          {EXAMAHEAD_INDEPENDENCE_DISCLAIMER}
        </p>
        <nav
          aria-label="Legal and compliance links"
          className="flex flex-wrap items-center gap-x-4 gap-y-1"
        >
          {LEGAL_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center type-caption font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
