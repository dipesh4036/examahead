import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { StepwellArchMotif } from "@/components/brand/stepwell-motif";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background bg-architectural-grid p-4 md:p-6">
      <Card className="relative w-full max-w-lg overflow-hidden">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <ExamAheadLogo showTagline />
            <div className="flex items-center gap-2">
              <Badge variant="brass">Forest &amp; Brass</Badge>
              <ThemeToggle />
            </div>
          </div>
          <CardTitle className="pt-4 font-serif text-2xl font-normal tracking-tight">
            <h1 className="font-serif text-2xl font-normal tracking-tight">
              ExamAhead Workspace &amp; Design System
            </h1>
          </CardTitle>
          <CardDescription>
            Development entry point for the Phase 03 application dashboard and the Forest &amp; Brass design system playground.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Independent companion for Gujarat government exam aspirants — not affiliated with any government body.
          </p>
          <StepwellArchMotif className="h-20 w-full opacity-75" />
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-3 border-t border-border-subtle pt-4">
          <Link
            href="/design-system"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Design System
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
