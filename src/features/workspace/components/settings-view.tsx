"use client";

import * as React from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { RotateCcw } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

export function SettingsView() {
  const {
    locale,
    setLocale,
    notificationPrefs,
    updateNotificationPrefs,
    dashboardPrefs,
    updateDashboardPrefs,
    resetDemoData,
  } = useDashboard();
  const { theme, setTheme } = useTheme();
  const [resetOpen, setResetOpen] = React.useState(false);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "સેટિંગ્સ" : "Settings"}
        description="Language, appearance, notification preferences, and dashboard defaults."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance & Language */}
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">
            Language &amp; Appearance
          </h2>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Interface language
            </label>
            <Select
              value={locale}
              onValueChange={(val) => setLocale((val ?? "en") as "en" | "gu")}
            >
              <SelectTrigger aria-label="Interface language">
                <SelectValue>
                  {locale === "gu" ? "ગુજરાતી (Gujarati)" : "English"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="gu">ગુજરાતી (Gujarati)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Color theme
            </label>
            <Select
              value={theme ?? "system"}
              onValueChange={(val) => setTheme(val ?? "system")}
            >
              <SelectTrigger aria-label="Color theme">
                <SelectValue>
                  {theme === "light"
                    ? "Light (Ivory & Forest)"
                    : theme === "dark"
                      ? "Dark (Deep Forest)"
                      : "System preference"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">System preference</SelectItem>
                <SelectItem value="light">Light (Ivory &amp; Forest)</SelectItem>
                <SelectItem value="dark">Dark (Deep Forest)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* Dashboard & Notification Preferences */}
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">
            Dashboard &amp; Notification Preferences
          </h2>

          <div className="flex flex-col gap-1">
            <Checkbox
              label="Application deadline reminders"
              checked={notificationPrefs.appDeadlines}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ appDeadlines: Boolean(c) })
              }
            />
            <Checkbox
              label="Admit card & result alerts"
              checked={notificationPrefs.admitCards}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ admitCards: Boolean(c) })
              }
            />
            <Checkbox
              label="Show Gujarat stepwell motif on welcome banner"
              checked={dashboardPrefs.showHeritageMotif}
              onCheckedChange={(c) =>
                updateDashboardPrefs({ showHeritageMotif: Boolean(c) })
              }
            />
          </div>
        </section>
      </div>

      {/* Privacy & Local UI Preferences */}
      <section className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-foreground">
            Privacy &amp; Local UI Preferences
          </h2>
          <p className="max-w-[65ch] text-xs leading-relaxed text-muted-foreground">
            Your profile, applications, bookmarks, and checklist are stored in your authenticated account database. Only harmless UI preferences (language and sidebar state) are stored in browser localStorage.
          </p>
        </div>

        <Dialog open={resetOpen} onOpenChange={setResetOpen}>
          <DialogTrigger
            render={
              <Button type="button" variant="outline" size="default" className="min-h-11 sm:min-h-10">
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset UI Preferences</span>
              </Button>
            }
          />
          <DialogContent closeLabel="Cancel reset">
            <DialogHeader>
              <DialogTitle>Reset local UI preferences?</DialogTitle>
              <DialogDescription>
                This resets browser-local language and sidebar preferences to their defaults. Your account profile, applications, bookmarks, and checklist in the database are not affected.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline">Cancel</Button>} />
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  resetDemoData();
                  setResetOpen(false);
                }}
              >
                Confirm Reset
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </PageContainer>
  );
}
