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
  Home,
  Newspaper,
  Settings,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

export interface NavCapabilities {
  authenticated: boolean;
  onboardingCompleted: boolean;
  isAdmin: boolean;
  userName: string | null;
  userEmail: string | null;
  materialsEnabled?: boolean;
}

export const GUEST_SHELL_CAPABILITIES: NavCapabilities = {
  authenticated: false,
  onboardingCompleted: false,
  isAdmin: false,
  userName: null,
  userEmail: null,
  materialsEnabled: false,
};

export type NavSection = "primary" | "explore" | "workspace" | "admin";

export interface NavItem {
  id: string;
  label: string;
  labelGu: string;
  href: string;
  icon: LucideIcon;
  section: NavSection;
  requiresAuth?: boolean;
  requiresOnboarded?: boolean;
  requiresAdmin?: boolean;
  requiresMaterials?: boolean;
}

export function getHomeHref(caps: Pick<NavCapabilities, "authenticated" | "onboardingCompleted">): string {
  return caps.authenticated && caps.onboardingCompleted ? "/dashboard" : "/";
}

export function getNavigationItems(caps: NavCapabilities): NavItem[] {
  const homeHref = getHomeHref(caps);
  const all: NavItem[] = [
    // Primary navigation
    {
      id: "home",
      label: "Home",
      labelGu: "હોમ",
      href: homeHref,
      icon: Home,
      section: "primary",
    },
    {
      id: "jobs",
      label: "Jobs",
      labelGu: "ભરતી",
      href: "/jobs",
      icon: Briefcase,
      section: "primary",
      requiresAuth: true,
    },
    {
      id: "updates",
      label: "Updates",
      labelGu: "અપડેટ્સ",
      href: "/updates",
      icon: Newspaper,
      section: "primary",
      requiresAuth: true,
    },
    {
      id: "calendar",
      label: "Calendar",
      labelGu: "કેલેન્ડર",
      href: "/exams/calendar",
      icon: CalendarDays,
      section: "primary",
      requiresAuth: true,
    },
    {
      id: "study",
      label: "Study",
      labelGu: "તૈયારી",
      href: "/preparation",
      icon: BookOpen,
      section: "primary",
      requiresAuth: true,
    },

    // Preserved essential authenticated exploration routes
    {
      id: "exams",
      label: "Exams",
      labelGu: "પરીક્ષાઓ",
      href: "/exams",
      icon: GraduationCap,
      section: "explore",
      requiresAuth: true,
    },
    {
      id: "syllabus",
      label: "Syllabus",
      labelGu: "અભ્યાસક્રમ",
      href: "/preparation/syllabus",
      icon: FileText,
      section: "explore",
      requiresAuth: true,
    },
    {
      id: "papers",
      label: "Previous Papers",
      labelGu: "અગાઉના પેપરો",
      href: "/preparation/papers",
      icon: Calendar,
      section: "explore",
      requiresAuth: true,
    },
    {
      id: "materials",
      label: "Study Materials",
      labelGu: "અભ્યાસ સામગ્રી",
      href: "/preparation/materials",
      icon: Files,
      section: "explore",
      requiresAuth: true,
      requiresOnboarded: true,
      requiresMaterials: true,
    },

    // MY WORKSPACE (Authenticated + Onboarded)
    {
      id: "saved-jobs",
      label: "Saved Jobs",
      labelGu: "સાચવેલી ભરતી",
      href: "/me/saved",
      icon: Bookmark,
      section: "workspace",
      requiresAuth: true,
      requiresOnboarded: true,
    },
    {
      id: "applications",
      label: "Applications",
      labelGu: "અરજીઓ",
      href: "/me/applications",
      icon: FileCheck2,
      section: "workspace",
      requiresAuth: true,
      requiresOnboarded: true,
    },
    {
      id: "documents",
      label: "Documents",
      labelGu: "દસ્તાવેજો",
      href: "/me/documents",
      icon: FolderCheck,
      section: "workspace",
      requiresAuth: true,
      requiresOnboarded: true,
    },
    {
      id: "notifications",
      label: "Notifications",
      labelGu: "સૂચનાઓ",
      href: "/me/notifications",
      icon: Bell,
      section: "workspace",
      requiresAuth: true,
      requiresOnboarded: true,
    },
    {
      id: "profile",
      label: "Profile",
      labelGu: "પ્રોફાઇલ",
      href: "/me/profile",
      icon: UserCheck,
      section: "workspace",
      requiresAuth: true,
      requiresOnboarded: true,
    },
    {
      id: "settings",
      label: "Settings",
      labelGu: "સેટિંગ્સ",
      href: "/settings",
      icon: Settings,
      section: "workspace",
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
      section: "admin",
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
      section: "admin",
      requiresAuth: true,
      requiresOnboarded: true,
      requiresAdmin: true,
      requiresMaterials: true,
    },
  ];

  return all.filter((item) => {
    if (item.requiresAuth && !caps.authenticated) return false;
    if (item.requiresOnboarded && !caps.onboardingCompleted) return false;
    if (item.requiresAdmin && !caps.isAdmin) return false;
    if (item.requiresMaterials && !caps.materialsEnabled) return false;
    return true;
  });
}

export function isNavItemActive(item: NavItem, rawPathname: string): boolean {
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "");
  if (item.href === "/") {
    return pathname === "/";
  }
  if (item.href === "/exams") {
    return pathname === "/exams" || (pathname.startsWith("/exams/") && !pathname.startsWith("/exams/calendar"));
  }
  if (item.href === "/preparation") {
    return pathname === "/preparation";
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function getMobileBottomNavItems(caps: NavCapabilities): NavItem[] {
  const items = getNavigationItems(caps);
  const bottomIds = new Set(["home", "jobs", "updates", "calendar"]);
  return items.filter((item) => bottomIds.has(item.id));
}

const BREADCRUMB_RULES: Array<{
  match: (pathname: string) => boolean;
  label: string;
}> = [
  { match: (p) => p === "/", label: "Home" },
  { match: (p) => p === "/dashboard", label: "Home" },
  { match: (p) => p.startsWith("/jobs/"), label: "Job Details" },
  { match: (p) => p === "/jobs", label: "Jobs" },
  { match: (p) => p.startsWith("/exams/calendar"), label: "Calendar" },
  { match: (p) => p.startsWith("/exams/"), label: "Exam Details" },
  { match: (p) => p === "/exams", label: "Exams" },
  { match: (p) => p.startsWith("/preparation/materials/upload"), label: "Upload Material" },
  { match: (p) => p.startsWith("/preparation/materials/mine"), label: "My Uploads" },
  { match: (p) => p.startsWith("/preparation/materials"), label: "Study Materials" },
  { match: (p) => p.startsWith("/preparation/syllabus"), label: "Syllabus" },
  { match: (p) => p.startsWith("/preparation/papers"), label: "Previous Papers" },
  { match: (p) => p.startsWith("/preparation"), label: "Study" },
  { match: (p) => p.startsWith("/updates/"), label: "Updates" },
  { match: (p) => p === "/updates", label: "Updates" },
  { match: (p) => p === "/me/applications", label: "Applications" },
  { match: (p) => p === "/me/saved", label: "Saved Jobs" },
  { match: (p) => p === "/me/notifications", label: "Notifications" },
  { match: (p) => p === "/me/profile", label: "Profile" },
  { match: (p) => p === "/me/documents", label: "Documents" },
  { match: (p) => p === "/settings", label: "Settings" },
  { match: (p) => p.startsWith("/admin/data-health"), label: "Data Health" },
  { match: (p) => p.startsWith("/admin/materials"), label: "Materials Moderation" },
];

export function resolveBreadcrumbLabel(rawPathname: string): string {
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "");
  return BREADCRUMB_RULES.find((r) => r.match(pathname))?.label ?? "ExamAhead";
}
