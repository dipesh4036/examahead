"use client";

import * as React from "react";
import {
  Filter,
  Info,
  Languages,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { StepwellArchMotif } from "@/components/brand/stepwell-motif";
import { AppShell, DEFAULT_APP_NAV_ITEMS } from "@/components/layout/app-shell";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { ExamCalendarList, type CalendarMilestone } from "@/components/shared/calendar-preview";
import { DocumentLink } from "@/components/shared/document-link";
import { ExamCard } from "@/components/shared/exam-card";
import { JobCard } from "@/components/shared/job-card";
import { NotificationItem } from "@/components/shared/notification-item";
import {
  RecruitmentTimeline,
  type TimelineEvent,
} from "@/components/shared/recruitment-timeline";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-panels";
import {
  DataTrustBadge,
  DeadlineIndicator,
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { FormField, Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TYPOGRAPHY_SCALE } from "@/config/design-tokens";
import { animateStaggerReveal } from "@/lib/motion";

type Locale = "en" | "gu";

const COPY = {
  en: {
    pageTitle: "ExamAhead Design System",
    pageDescription:
      "Forest & Brass visual language, typography, layout foundations, and reusable components for the Gujarat Government Exam Companion.",
    tagline: "Know what's next. Prepare better.",
    disclaimer:
      "Independent platform for Gujarat government exam aspirants. Not affiliated with any government board or official body.",
    langLabel: "ગુજરાતી",
    langAria: "Switch preview language to Gujarati",
    mockBanner:
      "Development playground — all job listings, dates, and recruitment timelines below use clearly labeled mock data.",
    jobTitle: "Junior Clerk (Class-3) — Combined Competitive Exam",
    jobAuthority: "Gujarat Subordinate Service Selection Board (GSSSB)",
    qualification: "Bachelor's degree in any discipline with CCC",
    examDate: "Not announced",
    eligibilityReason:
      "Informational check: degree and age range appear compatible; verify CCC certificate cut-off date in the official PDF.",
  },
  gu: {
    pageTitle: "ExamAhead ડિઝાઇન સિસ્ટમ",
    pageDescription:
      "ગુજરાત સરકારી પરીક્ષાના ઉમેદવારો માટે Forest & Brass વિઝ્યુઅલ ભાષા, ટાઇપોગ્રાફી, લેઆઉટ અને કમ્પોનન્ટ બેઝલાઇન.",
    tagline: "આગળ શું છે તે જાણો. વધુ સારી તૈયારી કરો.",
    disclaimer:
      "ગુજરાત સરકારી પરીક્ષાના ઉમેદવારો માટે સ્વતંત્ર પ્લેટફોર્મ. કોઈપણ સરકારી બોર્ડ કે સંસ્થા સાથે સંલગ્ન નથી.",
    langLabel: "English",
    langAria: "Switch preview language to English",
    mockBanner:
      "ડેવલપમેન્ટ પ્લેગ્રાઉન્ડ — નીચેની બધી ભરતી, તારીખો અને ટાઇમલાઇન માત્ર નમૂનારૂપ મોક ડેટા છે.",
    jobTitle: "જુનિયર ક્લાર્ક (વર્ગ-૩) — સંયુક્ત સ્પર્ધાત્મક પરીક્ષા",
    jobAuthority: "ગુજરાત ગૌણ સેવા પસંદગી મંડળ (GSSSB)",
    qualification: "કોઈપણ વિદ્યાશાખામાં સ્નાતક અને CCC પ્રમાણપત્ર",
    examDate: "જાહેર કરેલ નથી",
    eligibilityReason:
      "માત્ર માહિતી માટે: શૈક્ષણિક લાયકાત અને વયમર્યાદા સુસંગત જણાય છે; સત્તાવાર PDF માં CCC તારીખ ચકાસવી.",
  },
} as const;

const PALETTE_SWATCHES = [
  { name: "Forest Primary", hex: "#263C30", cls: "bg-primary text-primary-foreground" },
  { name: "Brass Accent", hex: "#B59B62", cls: "bg-primary text-primary-foreground" },
  { name: "Ivory Ground", hex: "#F5F3E8", cls: "bg-background text-foreground border border-border" },
  { name: "Elevated Card", hex: "#FBF9F1", cls: "bg-card text-card-foreground border border-border" },
  { name: "Muted Sage", hex: "#D4D9CC", cls: "bg-muted text-foreground" },
  { name: "Success", hex: "#1D5435", cls: "bg-success text-success-foreground" },
  { name: "Warning", hex: "#785212", cls: "bg-warning text-warning-foreground" },
  { name: "Danger", hex: "#991B1B", cls: "bg-danger text-danger-foreground" },
];

const MOCK_MILESTONES: CalendarMilestone[] = [
  {
    id: "m1",
    day: "18",
    month: "Dec",
    title: "GSSSB Junior Clerk Online Application Closes",
    authority: "GSSSB (Mock)",
    category: "application",
    timeIst: "23:59 IST",
  },
  {
    id: "m2",
    day: "21",
    month: "Dec",
    title: "Application Fee Payment Window Ends",
    authority: "GSSSB (Mock)",
    category: "fee",
    timeIst: "23:59 IST",
  },
  {
    id: "m3",
    day: "04",
    month: "Jan",
    title: "GPSC Class 1-2 Prelims Call Letter Expected",
    authority: "GPSC (Mock)",
    category: "admit_card",
  },
  {
    id: "m4",
    day: "19",
    month: "Jan",
    title: "Preliminary Examination (Paper I & II)",
    authority: "GPSC (Mock)",
    category: "exam",
    timeIst: "11:00 IST",
  },
];

const MOCK_TIMELINE: TimelineEvent[] = [
  {
    id: "t1",
    date: "01 Dec 2026",
    title: "Official Advertisement Published",
    detail: "Advt. No. 212/2026-27 released for 1,250 Class-3 posts.",
    kind: "completed",
  },
  {
    id: "t2",
    date: "12 Dec 2026",
    title: "Application Deadline Extended",
    detail: "Corrigendum extended online form submission from 15 Dec to 18 Dec 2026.",
    kind: "revised",
  },
  {
    id: "t3",
    date: "Q1 2027",
    title: "Preliminary Examination",
    detail: "Tentative schedule; exact date awaiting board notification.",
    kind: "upcoming",
  },
];

const MOCK_TABLE_ROWS = [
  {
    board: "GSSSB",
    post: "Junior Clerk (Class-3)",
    adNo: "212/2026-27",
    vacancies: "1,250",
    deadline: "18 Dec 2026",
    status: "open" as const,
  },
  {
    board: "GPSC",
    post: "Gujarat Administrative Service (Class 1-2)",
    adNo: "45/2026-27",
    vacancies: "165",
    deadline: "02 Jan 2027",
    status: "upcoming" as const,
  },
  {
    board: "GPSSB",
    post: "Talati-cum-Mantri",
    adNo: "10/2026-27",
    vacancies: "3,437",
    deadline: "30 Nov 2026",
    status: "closed" as const,
  },
];

export function DesignSystemPreview() {
  const [locale, setLocale] = React.useState<Locale>("en");
  const [activeNav, setActiveNav] = React.useState("home");
  const [bookmarked, setBookmarked] = React.useState(false);
  const [loadingDemo, setLoadingDemo] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [boardFilter, setBoardFilter] = React.useState("all");
  const [ageInput, setAgeInput] = React.useState("48");
  const [page, setPage] = React.useState(1);
  const [notifyUpdates, setNotifyUpdates] = React.useState(true);
  const [eligibilityMode, setEligibilityMode] = React.useState("general");
  const rootRef = React.useRef<HTMLDivElement>(null);

  const t = COPY[locale];

  React.useEffect(() => {
    if (!rootRef.current) return;
    const targets = rootRef.current.querySelectorAll("[data-reveal]");
    animateStaggerReveal(targets, { y: 10, duration: 0.35, stagger: 0.04 });
  }, []);

  const ageNum = Number(ageInput);
  const ageError =
    ageInput.trim() === ""
      ? undefined
      : Number.isNaN(ageNum) || ageNum < 18 || ageNum > 45
        ? locale === "en"
          ? "Enter an age between 18 and 45 years to test validation."
          : "ચકાસણી માટે ૧૮ થી ૪૫ વર્ષ વચ્ચેની ઉંમર દાખલ કરો."
        : undefined;

  return (
    <TooltipProvider>
      <AppShell
        navItems={DEFAULT_APP_NAV_ITEMS}
        activeNavId={activeNav}
        onNavSelect={setActiveNav}
        headerTitle="ExamAhead Design System"
        sidebarFooter={
          <p className="leading-relaxed">
            Internal baseline reference. Mock data only.
          </p>
        }
        headerActions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLocale((prev) => (prev === "en" ? "gu" : "en"))}
            aria-label={t.langAria}
            className="min-h-11 md:min-h-9"
          >
            <Languages className="size-4" aria-hidden="true" />
            <span>{t.langLabel}</span>
          </Button>
        }
      >
        <PageContainer ref={rootRef} lang={locale} className="flex flex-col gap-8">
          <PageHeader
            title={t.pageTitle}
            description={t.pageDescription}
            actions={
              <>
                <Sheet>
                  <SheetTrigger
                    render={
                      <Button variant="outline" size="default">
                        <Filter className="size-4" aria-hidden="true" />
                        <span>Mobile Drawer</span>
                      </Button>
                    }
                  />
                  <SheetContent side="right" closeLabel="Close filter drawer">
                    <SheetHeader>
                      <SheetTitle>Filter Recruitment</SheetTitle>
                      <SheetDescription>
                        Accessible drawer with focus trap and Escape dismissal.
                      </SheetDescription>
                    </SheetHeader>
                    <SheetBody className="flex flex-col gap-4">
                      <FormField id="drawer-kw" label="Exam keyword">
                        <Input id="drawer-kw" placeholder="GPSC, GSSSB, Clerk..." />
                      </FormField>
                      <Checkbox
                        label="Only show open applications"
                        checked={notifyUpdates}
                        onCheckedChange={(checked) => setNotifyUpdates(Boolean(checked))}
                      />
                    </SheetBody>
                    <SheetFooter>
                      <SheetClose render={<Button variant="outline">Cancel</Button>} />
                      <SheetClose render={<Button variant="default">Apply</Button>} />
                    </SheetFooter>
                  </SheetContent>
                </Sheet>

                <Dialog>
                  <DialogTrigger
                    render={
                      <Button variant="default" size="default">
                        <span>Source Policy</span>
                      </Button>
                    }
                  />
                  <DialogContent closeLabel="Close source policy dialog">
                    <DialogHeader>
                      <DialogTitle>Official Source Verification</DialogTitle>
                      <DialogDescription>
                        Every recruitment record links to its primary government notification.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogBody className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
                      <p>
                        ExamAhead is an independent study and tracking companion. Eligibility checks are informational only and never substitute for the official advertisement.
                      </p>
                      <div className="rounded-md border border-border bg-secondary p-3 text-foreground">
                        <p className="font-medium">Primary source pattern</p>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                          gsssb.gujarat.gov.in — synced 08 Dec 2026, 21:00 IST
                        </p>
                      </div>
                    </DialogBody>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline">Close</Button>} />
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            }
          />

          {/* Mock data notice */}
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-link" aria-hidden="true" />
            <span>{t.mockBanner}</span>
          </div>

          {/* 1. Brand Identity & Architectural Motif */}
          <section data-reveal aria-labelledby="sec-brand" className="grid gap-6 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-lg border border-border bg-card bg-architectural-grid p-6 lg:col-span-7">
              <div className="relative z-10 flex flex-col gap-4">
                <h2 id="sec-brand" className="text-lg font-semibold text-foreground">
                  Brand Identity &amp; Stepwell Motif
                </h2>
                <p className="font-serif text-3xl leading-tight text-foreground">
                  {t.tagline}
                </p>
                <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground">
                  {t.disclaimer}
                </p>
                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-md border border-border bg-[#F5F3E8] px-4 py-3">
                    <ExamAheadLogo variant="light" />
                    <span className="font-mono text-[11px] text-[#455348]">Light</span>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-[#2C3B32] bg-[#111814] px-4 py-3">
                    <ExamAheadLogo variant="dark" />
                    <span className="font-mono text-[11px] text-[#A7B2A8]">Dark</span>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-border bg-[#F5F3E8] px-4 py-3">
                    <ExamAheadLogo variant="mono-dark" />
                    <span className="font-mono text-[11px] text-[#455348]">Mono Dark</span>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-[#2C3B32] bg-[#263C30] px-4 py-3">
                    <ExamAheadLogo variant="mono-light" />
                    <span className="font-mono text-[11px] text-[#D4D9CC]">Mono Light</span>
                  </div>
                </div>
              </div>
              <StepwellArchMotif className="mt-4 h-24 w-full opacity-80" />
            </div>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Forest &amp; Brass Palette</CardTitle>
                <CardDescription>
                  High-contrast semantic tokens; brass reserved for restrained accents.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2.5">
                {PALETTE_SWATCHES.map((swatch) => (
                  <div
                    key={swatch.name}
                    className={`flex flex-col justify-between rounded-md p-3 ${swatch.cls}`}
                  >
                    <span className="text-xs font-semibold">{swatch.name}</span>
                    <span className="mt-2 font-mono text-[11px] opacity-85 tabular-nums">
                      {swatch.hex}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          {/* 2. Typography & Bilingual Specimen */}
          <section data-reveal aria-labelledby="sec-type">
            <Card>
              <CardHeader>
                <CardTitle id="sec-type">
                  Typography &amp; Bilingual Hierarchy
                </CardTitle>
                <CardDescription>
                  Instrument Serif for editorial focus, Geist Sans for interface clarity, Noto Sans Gujarati for Gujarati content, and Geist Mono for tabular data.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-12">
                <div className="flex flex-col gap-3 lg:col-span-7">
                  <p className="font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-foreground md:text-[52px]">
                    Clarity for every exam milestone.
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Body copy in Geist Sans stays crisp at 14–15px with 1.55 line height and 65ch comfortable measure.
                  </p>
                  <div className="overflow-x-auto pt-2">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2 pr-3 font-semibold">Role</th>
                          <th className="py-2 pr-3 font-semibold">Typeface</th>
                          <th className="py-2 pr-3 font-semibold">Desktop</th>
                          <th className="py-2 font-semibold">Mobile</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {TYPOGRAPHY_SCALE.map((row) => (
                          <tr key={row.role}>
                            <td className="py-2 pr-3 font-medium text-foreground">
                              {row.role}
                            </td>
                            <td className="py-2 pr-3 text-muted-foreground">
                              {row.font}
                            </td>
                            <td className="py-2 pr-3 font-mono tabular-nums">
                              {row.desktop}
                            </td>
                            <td className="py-2 font-mono tabular-nums">
                              {row.mobile}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div
                  lang="gu"
                  className="gujarati-body flex flex-col justify-between gap-3 rounded-md border border-border bg-background p-5 lg:col-span-5"
                >
                  <div className="flex flex-col gap-2">
                    <p className="text-lg font-semibold text-foreground">
                      ગુજરાત સરકારી પરીક્ષાઓની વિશ્વસનીય માર્ગદર્શિકા
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ઉમેદવારો પોતાની શૈક્ષણિક લાયકાત, વયમર્યાદા અને અરજી કરવાની અંતિમ તારીખ સરળતાથી ચકાસી શકે છે. દરેક માહિતી સત્તાવાર જાહેરાત સાથે જોડાયેલી રહે છે.
                    </p>
                  </div>
                  <div className="border-t border-border-subtle pt-3 font-mono text-xs text-foreground tabular-nums">
                    જાહેરાત: 212/2026-27 · જગ્યાઓ: 1,250 · તારીખ: 18 ડિસેમ્બર 2026
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* 3. Spacing, Grid & Architectural Borders */}
          <section data-reveal aria-labelledby="sec-grid">
            <Card>
              <CardHeader>
                <CardTitle id="sec-grid">Spacing Scale &amp; 12-Column Grid</CardTitle>
                <CardDescription>
                  4px base unit with hairline solid, dashed, and dotted structural borders.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end gap-3">
                  {[4, 8, 12, 16, 24, 32, 48, 64].map((px) => (
                    <div key={px} className="flex flex-col items-center gap-1.5">
                      <div
                        style={{ width: px, height: 24 }}
                        className="rounded-sm bg-primary/85"
                      />
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {px}px
                      </span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2 md:grid-cols-8 lg:grid-cols-12">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex h-9 items-center justify-center rounded-sm border border-hairline-dashed bg-secondary/40 font-mono text-[11px] text-muted-foreground tabular-nums"
                    >
                      {idx + 1}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>

          {/* 4. Interactive Controls */}
          <section data-reveal aria-labelledby="sec-controls" className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle id="sec-controls">Buttons, Tooltips &amp; Popovers</CardTitle>
                <CardDescription>
                  Restrained 6px radius, 32/40/48px heights, and explicit focus rings.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="default">Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button variant="link">Text link</Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm">32px Small</Button>
                  <Button size="default">40px Default</Button>
                  <Button size="lg">48px Large</Button>
                  <Button
                    variant="outline"
                    loading={loadingDemo}
                    onClick={() => {
                      setLoadingDemo(true);
                      setTimeout(() => setLoadingDemo(false), 1000);
                    }}
                  >
                    {loadingDemo ? "Syncing..." : "Loading state"}
                  </Button>
                  <Button disabled>Disabled</Button>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button variant="outline" size="sm">
                          Hover for Tooltip
                        </Button>
                      }
                    />
                    <TooltipContent>
                      Dates are displayed in Asia/Kolkata (IST).
                    </TooltipContent>
                  </Tooltip>

                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button variant="outline" size="sm">
                          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                          <span>Quick Popover</span>
                        </Button>
                      }
                    />
                    <PopoverContent>
                      <p className="font-semibold text-foreground">Sync Status</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Official portals checked every 6 hours for corrigenda and date extensions.
                      </p>
                      <div className="mt-3 flex justify-end">
                        <PopoverClose render={<Button size="sm" variant="secondary">Done</Button>} />
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Inputs, Select, Checkbox &amp; Radio</CardTitle>
                <CardDescription>
                  Accessible labels, hints, and error recovery states.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <FormField id="ds-search" label="Search exams" hint="Board, post, or ad number.">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="ds-search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="GSSSB Clerk..."
                      className="pl-9"
                    />
                  </div>
                </FormField>

                <FormField id="ds-board" label="Recruiting board">
                  <Select
                    value={boardFilter}
                    onValueChange={(val) => {
                      if (val) setBoardFilter(val);
                    }}
                  >
                    <SelectTrigger id="ds-board" aria-label="Recruiting board">
                      <SelectValue placeholder="All boards" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Gujarat Boards</SelectItem>
                      <SelectItem value="gpsc">GPSC</SelectItem>
                      <SelectItem value="gsssb">GSSSB</SelectItem>
                      <SelectItem value="gpssb">GPSSB</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField
                  id="ds-age"
                  label="Candidate age"
                  hint="Valid range: 18–45 years."
                  error={ageError}
                  required
                >
                  <Input
                    id="ds-age"
                    type="number"
                    inputMode="numeric"
                    value={ageInput}
                    onChange={(e) => setAgeInput(e.target.value)}
                    aria-invalid={Boolean(ageError)}
                  />
                </FormField>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-foreground">
                    Reservation category
                  </span>
                  <RadioGroup
                    value={eligibilityMode}
                    onValueChange={(v) => setEligibilityMode(String(v))}
                    aria-label="Reservation category"
                  >
                    <RadioItem value="general" label="General (Unreserved)" />
                    <RadioItem value="sebc" label="SEBC / OBC" />
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* 5. Semantic Badges, Table & Pagination */}
          <section data-reveal aria-labelledby="sec-table" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="sec-table" className="text-lg font-semibold text-foreground">
                Status System, Table &amp; Pagination
              </h2>
              <div className="flex flex-wrap gap-2">
                <EligibilityBadge state="eligible" />
                <EligibilityBadge state="not_eligible" />
                <EligibilityBadge state="needs_verification" />
                <DataTrustBadge state="verified" />
                <DataTrustBadge state="extracted" />
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Board</TableHead>
                  <TableHead>Examination / Post (Mock)</TableHead>
                  <TableHead>Advt. No.</TableHead>
                  <TableHead>Vacancies</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_TABLE_ROWS.map((row) => (
                  <TableRow key={row.adNo}>
                    <TableCell className="font-semibold">{row.board}</TableCell>
                    <TableCell>{row.post}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {row.adNo}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">
                      {row.vacancies}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {row.deadline}
                    </TableCell>
                    <TableCell>
                      <RecruitmentStatusBadge status={row.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Pagination page={page} totalPages={4} onPageChange={setPage} />
          </section>

          {/* 6. Domain Composition & Dashboard Modules */}
          <section data-reveal aria-labelledby="sec-domain" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="sec-domain" className="text-lg font-semibold text-foreground">
                Domain Components &amp; Dashboard Composition (Mock Data)
              </h2>
              <Badge variant="outline">Asia/Kolkata (IST)</Badge>
            </div>

            <Tabs defaultValue="cards">
              <TabsList aria-label="Domain component groups">
                <TabsTrigger value="cards">Job &amp; Exam Cards</TabsTrigger>
                <TabsTrigger value="schedule">Calendar &amp; Timeline</TabsTrigger>
                <TabsTrigger value="updates">Updates &amp; Documents</TabsTrigger>
                <TabsTrigger value="states">Empty, Loading &amp; Error</TabsTrigger>
              </TabsList>

              <TabsContent value="cards" className="grid gap-6 pt-2 lg:grid-cols-12">
                <JobCard
                  className="lg:col-span-7"
                  title={t.jobTitle}
                  authority={t.jobAuthority}
                  adNumber="Advt. 212/2026-27"
                  postClass="Class-3"
                  vacancies="1,250"
                  qualification={t.qualification}
                  salary="₹26,000 / month"
                  applicationDeadline="18 Dec 2026, 23:59 IST"
                  feeDeadline="21 Dec 2026, 23:59 IST"
                  examDate={t.examDate}
                  status="open"
                  eligibility="needs_verification"
                  eligibilityReason={t.eligibilityReason}
                  bookmarked={bookmarked}
                  onToggleBookmark={() => setBookmarked((b) => !b)}
                />

                <div className="flex flex-col gap-4 lg:col-span-5">
                  <ExamCard
                    title="GPSC Civil Services (Class 1-2)"
                    authority="Gujarat Public Service Commission"
                    stageLabel="Prelims Upcoming"
                    nextDateLabel="19 Jan 2027"
                    syllabusSummary="General Studies Paper I & II covering Indian Polity, Gujarat History, Economy, and Reasoning."
                  />
                  <DeadlineIndicator
                    kind="application"
                    dateLabel="18 Dec 2026 · 23:59 IST"
                    urgent
                  />
                  <DeadlineIndicator
                    kind="fee"
                    dateLabel="21 Dec 2026 · 23:59 IST"
                  />
                </div>
              </TabsContent>

              <TabsContent value="schedule" className="grid gap-6 pt-2 lg:grid-cols-12">
                <ExamCalendarList
                  className="lg:col-span-7"
                  milestones={MOCK_MILESTONES}
                />
                <Card className="lg:col-span-5">
                  <CardHeader>
                    <CardTitle>Recruitment Lifecycle</CardTitle>
                    <CardDescription>
                      Tracks original notifications alongside revised corrigenda.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RecruitmentTimeline events={MOCK_TIMELINE} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="updates" className="grid gap-6 pt-2 lg:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <NotificationItem
                    typeLabel="Corrigendum"
                    title="Extension of online application window for Junior Clerk (Class-3)"
                    authority="GSSSB"
                    adNumber="212/2026-27"
                    publishedDate="12 Dec 2026"
                  />
                  <NotificationItem
                    typeLabel="Provisional Key"
                    title="Provisional answer key and objection link published"
                    authority="GPSSB"
                    adNumber="10/2026-27"
                    publishedDate="06 Dec 2026"
                    needsReview
                  />
                </div>
                <div className="flex flex-col gap-3">
                  <DocumentLink
                    title="Official Recruitment Advertisement (PDF)"
                    authority="GSSSB · gsssb.gujarat.gov.in"
                    publishedDate="01 Dec 2026"
                    pageRef="Pages 1–18"
                    href="#official-pdf"
                  />
                  <DocumentLink
                    title="Corrigendum — Date Extension Notice"
                    authority="GSSSB · gsssb.gujarat.gov.in"
                    publishedDate="12 Dec 2026"
                    pageRef="Page 1"
                    href="#corrigendum-pdf"
                  />
                </div>
              </TabsContent>

              <TabsContent value="states" className="grid gap-6 pt-2 md:grid-cols-3">
                <EmptyState
                  title="No matching exams"
                  description="No recruitment posts match your active filters. Reset filters to view all Gujarat boards."
                  actionLabel="Reset filters"
                />
                <LoadingState />
                <ErrorState
                  title="Source sync failed"
                  description="Unable to reach the official board portal. Showing last-known verified snapshot."
                  lastKnownTimestamp="08 Dec 2026, 18:00 IST"
                  onRetry={() => {}}
                />
              </TabsContent>
            </Tabs>
          </section>
        </PageContainer>
      </AppShell>
    </TooltipProvider>
  );
}
