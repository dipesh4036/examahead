"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Settings } from "lucide-react";
import { StepwellArchMotif } from "@/components/brand/stepwell-motif";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_USER_PROFILE } from "@/features/dashboard/data/mock-data";

export function WelcomeBanner() {
  const { locale, profile } = useDashboard();
  const { data: session } = useSession();
  const displayName = session?.user?.name ?? profile.name;

  const greeting =
    locale === "gu"
      ? `શુભ સાંજ, ${displayName}`
      : `Good evening, ${displayName}`;

  const dateLabel =
    locale === "gu" ? "મંગળવાર, 08 ડિસેમ્બર 2026 · IST" : "Tuesday, 08 Dec 2026 · IST";

  const contextCopy =
    locale === "gu"
      ? "GSSSB જુનિયર ક્લાર્ક અરજી માટે ૩ દિવસ બાકી છે અને GPSC STI પ્રિલિમ્સ ૨૨ ડિસેમ્બરે છે."
      : "GSSSB Junior Clerk closes in 3 days, and GPSC State Tax Inspector Prelims is scheduled for 22 Dec.";

  return (
    <section
      id="welcome-section"
      aria-labelledby="welcome-heading"
      className="relative overflow-hidden rounded-lg border border-border bg-card bg-architectural-grid px-5 py-4 md:px-6 md:py-5"
    >
      <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {dateLabel}
          </p>
          <h1
            id="welcome-heading"
            className="font-serif text-2xl leading-tight font-normal tracking-[-0.02em] text-foreground md:text-[30px]"
          >
            {greeting}
          </h1>
          <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
            {contextCopy}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Dialog>
            <DialogTrigger
              render={
                <Button type="button" variant="outline" size="sm">
                  <Settings className="size-4" aria-hidden="true" />
                  <span>
                    {locale === "gu" ? "પ્રોફાઇલ સેટિંગ્સ" : "Profile settings"}
                  </span>
                </Button>
              }
            />
            <DialogContent closeLabel="Close profile summary">
              <DialogHeader>
                <DialogTitle>
                  {locale === "gu" ? "ઉમેદવાર પ્રોફાઇલ (ડેમો)" : "Aspirant Profile (Demo)"}
                </DialogTitle>
                <DialogDescription>
                  {locale === "gu"
                    ? "પાત્રતા તપાસ માટે વપરાતી વિગતો."
                    : "Profile attributes used for informational eligibility matching."}
                </DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-background p-3.5">
                  <div>
                    <span className="block text-xs text-muted-foreground">Name</span>
                    <span className="font-medium text-foreground">
                      {MOCK_USER_PROFILE.name}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-muted-foreground">Target Boards</span>
                    <span className="font-medium text-foreground">
                      {MOCK_USER_PROFILE.targetBoards}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-xs text-muted-foreground">
                      Education &amp; Category
                    </span>
                    <span className="font-medium text-foreground">
                      {MOCK_USER_PROFILE.qualificationSummary}
                    </span>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Full profile editing and authentication will be connected in the workspace phase.
                </p>
              </DialogBody>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Close</Button>} />
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Subtle Gujarat stepwell heritage linework positioned cleanly on desktop right */}
      <StepwellArchMotif className="pointer-events-none absolute right-4 bottom-0 hidden h-24 w-48 opacity-40 lg:block" />
    </section>
  );
}
