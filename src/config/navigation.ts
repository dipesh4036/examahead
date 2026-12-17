import {
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarDays,
  Database,
  FileCheck2,
  Files,
  FileText,
  FolderCheck,
  GraduationCap,
  LayoutDashboard,
  Newspaper,
  Settings,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

export type NavGroupId = "discover" | "prepare" | "workspace" | "account" | "admin";

export interface NavGroupMeta {
  id: NavGroupId;
  label: string;
  labelGu: string;
}

export const NAV_GROUPS: Record<NavGroupId, NavGroupMeta> = {
  discover: { id: "discover", label: "Discover", labelGu: "શોધો" },
  prepare: { id: "prepare", label: "Explore", labelGu: "વધુ" },
  workspace: { id: "workspace", label: "My activity", labelGu: "મારી પ્રવૃત્તિ" },
  account: { id: "account", label: "Account", labelGu: "ખાતું" },
  admin: { id: "admin", label: "Admin", labelGu: "એડમિન" },
};

export interface NavSubItem {
  id: string;
  label: string;
  labelGu: string;
  href: string;
  authorityParam?: string;
}

export interface SidebarNavItem {
  id: string;
  label: string;
  labelGu: string;
  href: string;
  icon: LucideIcon;
  group: NavGroupId;
  requiresAuth?: boolean;
  requiresOnboarded?: boolean;
  requiresAdmin?: boolean;
  children?: NavSubItem[];
}

export const DASHBOARD_NAV_ITEMS: SidebarNavItem[] = [
  // Discover (Public)
  {
    id: "discover-jobs",
    label: "Jobs",
    labelGu: "ભરતી",
    href: "/jobs",
    icon: Briefcase,
    group: "discover",
  },
  {
    id: "latest-updates",
    label: "Updates",
    labelGu: "અપડેટ્સ",
    href: "/updates",
    icon: Newspaper,
    group: "discover",
  },
  {
    id: "exams",
    label: "Exams",
    labelGu: "પરીક્ષાઓ",
    href: "/exams",
    icon: GraduationCap,
    group: "discover",
  },
  {
    id: "exam-calendar",
    label: "Calendar",
    labelGu: "કેલેન્ડર",
    href: "/exams/calendar",
    icon: CalendarDays,
    group: "discover",
  },

  // Prepare (Public)
  {
    id: "preparation",
    label: "Study",
    labelGu: "તૈયારી",
    href: "/preparation",
    icon: BookOpen,
    group: "prepare",
  },
  {
    id: "prep-syllabus",
    label: "Syllabus",
    labelGu: "અભ્યાસક્રમ",
    href: "/preparation/syllabus",
    icon: FileText,
    group: "prepare",
  },
  {
    id: "prep-papers",
    label: "Previous Papers",
    labelGu: "અગાઉના પેપરો",
    href: "/preparation/papers",
    icon: Calendar,
    group: "prepare",
  },
  {
    id: "prep-materials",
    label: "Study Materials",
    labelGu: "અભ્યાસ સામગ્રી",
    href: "/preparation/materials",
    icon: Files,
    group: "prepare",
    requiresAuth: true,
    requiresOnboarded: true,
  },

  // My activity (Authenticated + Onboarded)
  {
    id: "overview",
    label: "Home",
    labelGu: "હોમ",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "workspace",
    requiresAuth: true,
    requiresOnboarded: true,
  },
  {
    id: "my-applications",
    label: "My Applications",
    labelGu: "મારી અરજીઓ",
    href: "/me/applications",
    icon: FileCheck2,
    group: "workspace",
    requiresAuth: true,
    requiresOnboarded: true,
  },
  {
    id: "saved-jobs",
    label: "Saved",
    labelGu: "સાચવેલું",
    href: "/me/saved",
    icon: Bookmark,
    group: "workspace",
    requiresAuth: true,
    requiresOnboarded: true,
  },
  {
    id: "documents",
    label: "Documents",
    labelGu: "દસ્તાવેજો",
    href: "/me/documents",
    icon: FolderCheck,
    group: "workspace",
    requiresAuth: true,
    requiresOnboarded: true,
  },
  {
    id: "notifications",
    label: "Notifications",
    labelGu: "સૂચનાઓ",
    href: "/me/notifications",
    icon: Bell,
    group: "workspace",
    requiresAuth: true,
    requiresOnboarded: true,
  },

  // Account (Authenticated + Onboarded)
  {
    id: "profile",
    label: "Profile",
    labelGu: "પ્રોફાઇલ",
    href: "/me/profile",
    icon: UserCheck,
    group: "account",
    requiresAuth: true,
    requiresOnboarded: true,
  },
  {
    id: "settings",
    label: "Settings",
    labelGu: "સેટિંગ્સ",
    href: "/settings",
    icon: Settings,
    group: "account",
    requiresAuth: true,
    requiresOnboarded: true,
  },

  // Admin
  {
    id: "admin-data-health",
    label: "Data Health",
    labelGu: "ડેટા હેલ્થ",
    href: "/admin/data-health",
    icon: Database,
    group: "admin",
    requiresAuth: true,
    requiresOnboarded: true,
    requiresAdmin: true,
  },
  {
    id: "admin-materials",
    label: "Materials Moderation",
    labelGu: "સામગ્રી મોડરેશન",
    href: "/admin/materials",
    icon: ShieldCheck,
    group: "admin",
    requiresAuth: true,
    requiresOnboarded: true,
    requiresAdmin: true,
  },
];

export function getVisibleNavItems(options: {
  authenticated: boolean;
  onboardingCompleted?: boolean;
  isAdmin?: boolean;
}): SidebarNavItem[] {
  const onboarded = options.onboardingCompleted ?? true;
  return DASHBOARD_NAV_ITEMS.filter((item) => {
    if (item.requiresAdmin && !options.isAdmin) return false;
    if (item.requiresAuth && !options.authenticated) return false;
    if (item.requiresOnboarded && !onboarded) return false;
    return true;
  });
}

export function getDesktopPrimaryNavItems(options: {
  authenticated: boolean;
  onboardingCompleted?: boolean;
}): SidebarNavItem[] {
  const onboarded = options.authenticated && (options.onboardingCompleted ?? false);
  const ids = onboarded
    ? ["overview", "discover-jobs", "latest-updates", "exam-calendar", "preparation"]
    : ["discover-jobs", "latest-updates", "exam-calendar", "preparation"];
  return ids
    .map((id) => DASHBOARD_NAV_ITEMS.find((item) => item.id === id))
    .filter((item): item is SidebarNavItem => Boolean(item));
}

export function getMobilePrimaryNavItems(options: {
  authenticated: boolean;
  onboardingCompleted?: boolean;
}): SidebarNavItem[] {
  const onboarded = options.authenticated && (options.onboardingCompleted ?? false);
  const ids = onboarded
    ? ["overview", "discover-jobs", "exam-calendar", "preparation"]
    : ["discover-jobs", "latest-updates", "exam-calendar", "preparation"];
  return ids
    .map((id) => DASHBOARD_NAV_ITEMS.find((item) => item.id === id))
    .filter((item): item is SidebarNavItem => Boolean(item));
}

function normalizePathname(pathname: string): string {
  if (pathname.length > 1) {
    return pathname.replace(/\/+$/, "");
  }
  return pathname;
}

export function isNavItemActive(item: SidebarNavItem, rawPathname: string): boolean {
  const pathname = normalizePathname(rawPathname);
  if (item.id === "overview") return pathname === "/dashboard";
  if (item.id === "discover-jobs") return pathname === "/jobs" || pathname.startsWith("/jobs/");
  if (item.id === "latest-updates") return pathname === "/updates" || pathname.startsWith("/updates/");
  if (item.id === "exams") {
    return (
      pathname === "/exams" ||
      (pathname.startsWith("/exams/") && !pathname.startsWith("/exams/calendar"))
    );
  }
  if (item.id === "exam-calendar") return pathname === "/exams/calendar" || pathname.startsWith("/exams/calendar/");
  if (item.id === "preparation") return pathname === "/preparation" || pathname.startsWith("/preparation/");
  if (item.id === "prep-syllabus") return pathname.startsWith("/preparation/syllabus");
  if (item.id === "prep-papers") return pathname.startsWith("/preparation/papers");
  if (item.id === "prep-materials") return pathname.startsWith("/preparation/materials");
  if (item.id === "my-applications") return pathname === "/me/applications";
  if (item.id === "saved-jobs") return pathname === "/me/saved";
  if (item.id === "documents") return pathname === "/me/documents";
  if (item.id === "notifications") return pathname === "/me/notifications";
  if (item.id === "profile") return pathname === "/me/profile";
  if (item.id === "settings") return pathname === "/settings";
  if (item.id === "admin-data-health") return pathname.startsWith("/admin/data-health");
  if (item.id === "admin-materials") return pathname.startsWith("/admin/materials");
  return pathname === item.href;
}

export function isNavSubItemActive(
  sub: NavSubItem,
  pathname: string,
  currentAuthority: string | null
): boolean {
  if (!pathname.startsWith("/jobs")) return false;
  if (!sub.authorityParam) {
    return !currentAuthority || currentAuthority === "all";
  }
  return currentAuthority?.toUpperCase() === sub.authorityParam.toUpperCase();
}

export interface QuickSearchLink {
  label: string;
  href: string;
  tag: string;
}

export function getQuickSearchLinks(options: {
  authenticated: boolean;
  onboardingCompleted?: boolean;
  isAdmin?: boolean;
  query: string;
  locale: "en" | "gu";
}): QuickSearchLink[] {
  const trimmed = options.query.trim();
  const gu = options.locale === "gu";
  const links: QuickSearchLink[] = [
    {
      label: trimmed
        ? gu
          ? `"${trimmed}" માટે ભરતી શોધો`
          : `Search "${trimmed}" in Jobs`
        : gu
          ? "બધી ભરતીઓ જુઓ"
          : "Browse All Jobs",
      href: trimmed ? `/jobs?q=${encodeURIComponent(trimmed)}` : "/jobs",
      tag: gu ? "ભરતી" : "Jobs",
    },
    {
      label: gu ? "તાજા અપડેટ્સ અને સુધારા" : "Latest Updates & Corrigenda",
      href: "/updates",
      tag: gu ? "અપડેટ્સ" : "Updates",
    },
    {
      label: gu ? "પરીક્ષા કેલેન્ડર (IST)" : "Interactive Exam Calendar",
      href: "/exams/calendar",
      tag: gu ? "કેલેન્ડર" : "Calendar",
    },
    {
      label: gu ? "અભ્યાસક્રમ અને અગાઉના પેપરો" : "Preparation Hub & Previous Papers",
      href: "/preparation",
      tag: gu ? "તૈયારી" : "Prepare",
    },
  ];

  if (options.authenticated && options.onboardingCompleted) {
    links.push({
      label: gu ? "મારી અરજીઓ ટ્રેક કરો" : "My Applications Tracker",
      href: "/me/applications",
      tag: gu ? "કાર્યસ્થળ" : "Workspace",
    });
  } else if (options.authenticated && !options.onboardingCompleted) {
    links.push({
      label: gu ? "ઓનબોર્ડિંગ પૂર્ણ કરો" : "Complete Onboarding",
      href: "/onboarding",
      tag: gu ? "ખાતું" : "Account",
    });
  }

  if (options.authenticated && options.isAdmin) {
    links.push({
      label: gu ? "એડમિન ડેટા હેલ્થ" : "Admin Data Health",
      href: "/admin/data-health",
      tag: gu ? "એડમિન" : "Admin",
    });
  }

  return links;
}

const BREADCRUMB_RULES: Array<{
  match: (pathname: string) => boolean;
  en: string;
  gu: string;
}> = [
  { match: (p) => p.startsWith("/jobs/"), en: "Job Details", gu: "ભરતી વિગતો" },
  { match: (p) => p === "/jobs", en: "Discover Jobs", gu: "ભરતી શોધો" },
  { match: (p) => p.startsWith("/exams/calendar"), en: "Exam Calendar", gu: "પરીક્ષા કેલેન્ડર" },
  { match: (p) => p.startsWith("/exams/"), en: "Exam Hub", gu: "પરીક્ષા હબ" },
  { match: (p) => p === "/exams", en: "Exams", gu: "પરીક્ષાઓ" },
  { match: (p) => p.startsWith("/preparation/materials/upload"), en: "Share PDF", gu: "PDF શેર કરો" },
  { match: (p) => p.startsWith("/preparation/materials/mine"), en: "My Uploads", gu: "મારા અપલોડ્સ" },
  { match: (p) => p.startsWith("/preparation/materials"), en: "Study Materials", gu: "અભ્યાસ સામગ્રી" },
  { match: (p) => p.startsWith("/preparation/syllabus"), en: "Syllabus", gu: "અભ્યાસક્રમ" },
  { match: (p) => p.startsWith("/preparation/papers"), en: "Previous Papers", gu: "અગાઉના પેપરો" },
  { match: (p) => p.startsWith("/preparation"), en: "Preparation", gu: "તૈયારી" },
  { match: (p) => p === "/updates/new-recruitment", en: "New Recruitment", gu: "નવી ભરતી" },
  { match: (p) => p === "/updates/admit-cards", en: "Admit Cards", gu: "કોલ લેટર" },
  { match: (p) => p === "/updates/results", en: "Results", gu: "પરિણામ" },
  { match: (p) => p === "/updates/answer-keys", en: "Answer Keys", gu: "આન્સર કી" },
  { match: (p) => p === "/updates/corrigendum", en: "Corrigendum", gu: "સુધારો" },
  { match: (p) => p === "/updates/exam-schedule", en: "Exam Schedule", gu: "પરીક્ષા કાર્યક્રમ" },
  { match: (p) => p === "/updates/document-verification", en: "Doc Verification", gu: "ડોક્યુમેન્ટ ચકાસણી" },
  { match: (p) => p.startsWith("/updates/"), en: "Notice Details", gu: "નોટિસ વિગતો" },
  { match: (p) => p === "/updates", en: "Latest Updates", gu: "તાજા અપડેટ્સ" },
  { match: (p) => p === "/me/applications", en: "My Applications", gu: "મારી અરજીઓ" },
  { match: (p) => p === "/me/saved", en: "Saved Resources", gu: "સાચવેલા સંસાધનો" },
  { match: (p) => p === "/me/notifications", en: "Notifications", gu: "સૂચનાઓ" },
  { match: (p) => p === "/me/profile", en: "Profile", gu: "પ્રોફાઇલ" },
  { match: (p) => p === "/me/documents", en: "Document Checklist", gu: "દસ્તાવેજ ચેકલિસ્ટ" },
  { match: (p) => p === "/settings", en: "Settings", gu: "સેટિંગ્સ" },
  { match: (p) => p.startsWith("/admin/data-health"), en: "Data Health", gu: "ડેટા હેલ્થ" },
  { match: (p) => p.startsWith("/admin/materials"), en: "Materials Moderation", gu: "સામગ્રી મોડરેશન" },
  { match: (p) => p === "/dashboard", en: "Home", gu: "હોમ" },
];

export function resolveBreadcrumbLabel(
  rawPathname: string,
  locale: "en" | "gu"
): string {
  const pathname = normalizePathname(rawPathname);
  const found = BREADCRUMB_RULES.find((r) => r.match(pathname));
  if (found) return locale === "gu" ? found.gu : found.en;
  return locale === "gu" ? "હોમ" : "Home";
}
