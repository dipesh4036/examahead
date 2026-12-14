import {
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarDays,
  Database,
  FileCheck2,
  FileText,
  FolderCheck,
  GraduationCap,
  LayoutDashboard,
  Newspaper,
  Settings,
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
  prepare: { id: "prepare", label: "Prepare", labelGu: "તૈયારી" },
  workspace: { id: "workspace", label: "My Workspace", labelGu: "મારું કાર્યસ્થળ" },
  account: { id: "account", label: "Account", labelGu: "ખાતું" },
  admin: { id: "admin", label: "Admin", labelGu: "એડમિન" },
};

export interface NavSubItem {
  id: string;
  label: string;
  labelGu: string;
  href: string;
  departmentFilter?: "ALL" | "GPSC" | "GSSSB" | "GPSSB" | "OTHER";
}

export interface SidebarNavItem {
  id: string;
  label: string;
  labelGu: string;
  href: string;
  icon: LucideIcon;
  group: NavGroupId;
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
  mobilePrimary?: boolean;
  children?: NavSubItem[];
}

export const DASHBOARD_NAV_ITEMS: SidebarNavItem[] = [
  // Discover (Public)
  {
    id: "discover-jobs",
    label: "Jobs",
    labelGu: "ભરતીઓ",
    href: "/jobs",
    icon: Briefcase,
    group: "discover",
    mobilePrimary: true,
    children: [
      {
        id: "jobs-all",
        label: "All Recruitment",
        labelGu: "બધી ભરતી",
        href: "/jobs",
        departmentFilter: "ALL",
      },
      {
        id: "jobs-gpsc",
        label: "GPSC",
        labelGu: "GPSC",
        href: "/jobs?authority=GPSC",
        departmentFilter: "GPSC",
      },
      {
        id: "jobs-gsssb",
        label: "GSSSB",
        labelGu: "GSSSB",
        href: "/jobs?authority=GSSSB",
        departmentFilter: "GSSSB",
      },
      {
        id: "jobs-gpssb",
        label: "GPSSB",
        labelGu: "GPSSB",
        href: "/jobs?authority=GPSSB",
        departmentFilter: "GPSSB",
      },
    ],
  },
  {
    id: "latest-updates",
    label: "Latest Updates",
    labelGu: "તાજા અપડેટ્સ",
    href: "/updates",
    icon: Newspaper,
    group: "discover",
    mobilePrimary: true,
  },
  {
    id: "exams",
    label: "Exams",
    labelGu: "પરીક્ષાઓ",
    href: "/exams",
    icon: GraduationCap,
    group: "discover",
    mobilePrimary: true,
  },
  {
    id: "exam-calendar",
    label: "Calendar",
    labelGu: "કેલેન્ડર",
    href: "/exams/calendar",
    icon: CalendarDays,
    group: "discover",
    mobilePrimary: true,
  },

  // Prepare (Public)
  {
    id: "preparation",
    label: "Preparation",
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

  // My Workspace (Authenticated + Onboarded)
  {
    id: "overview",
    label: "Overview",
    labelGu: "ઝાંખી",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "workspace",
    requiresAuth: true,
  },
  {
    id: "my-applications",
    label: "My Applications",
    labelGu: "મારી અરજીઓ",
    href: "/me/applications",
    icon: FileCheck2,
    group: "workspace",
    requiresAuth: true,
  },
  {
    id: "saved-jobs",
    label: "Saved Resources",
    labelGu: "સાચવેલા સંસાધનો",
    href: "/me/saved",
    icon: Bookmark,
    group: "workspace",
    requiresAuth: true,
  },
  {
    id: "documents",
    label: "Documents",
    labelGu: "દસ્તાવેજો",
    href: "/me/documents",
    icon: FolderCheck,
    group: "workspace",
    requiresAuth: true,
  },
  {
    id: "notifications",
    label: "Notifications",
    labelGu: "સૂચનાઓ",
    href: "/me/notifications",
    icon: Bell,
    group: "workspace",
    requiresAuth: true,
  },

  // Account (Authenticated)
  {
    id: "profile",
    label: "Profile",
    labelGu: "પ્રોફાઇલ",
    href: "/me/profile",
    icon: UserCheck,
    group: "account",
    requiresAuth: true,
  },
  {
    id: "settings",
    label: "Settings",
    labelGu: "સેટિંગ્સ",
    href: "/settings",
    icon: Settings,
    group: "account",
    requiresAuth: true,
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
    requiresAdmin: true,
  },
];

export function getVisibleNavItems(options: {
  authenticated: boolean;
  isAdmin?: boolean;
}): SidebarNavItem[] {
  return DASHBOARD_NAV_ITEMS.filter((item) => {
    if (item.requiresAdmin && !options.isAdmin) return false;
    if (item.requiresAuth && !options.authenticated) return false;
    return true;
  });
}

export function isNavItemActive(item: SidebarNavItem, pathname: string): boolean {
  if (item.id === "overview") return pathname === "/dashboard";
  if (item.id === "discover-jobs") return pathname.startsWith("/jobs");
  if (item.id === "latest-updates") return pathname.startsWith("/updates");
  if (item.id === "exams") {
    return pathname === "/exams" || (pathname.startsWith("/exams/") && !pathname.startsWith("/exams/calendar"));
  }
  if (item.id === "exam-calendar") return pathname.startsWith("/exams/calendar");
  if (item.id === "preparation") return pathname === "/preparation";
  if (item.id === "prep-syllabus") return pathname.startsWith("/preparation/syllabus");
  if (item.id === "prep-papers") return pathname.startsWith("/preparation/papers");
  if (item.id === "my-applications") return pathname === "/me/applications";
  if (item.id === "saved-jobs") return pathname === "/me/saved";
  if (item.id === "documents") return pathname === "/me/documents";
  if (item.id === "notifications") return pathname === "/me/notifications";
  if (item.id === "profile") return pathname === "/me/profile";
  if (item.id === "settings") return pathname === "/settings";
  if (item.id === "admin-data-health") return pathname.startsWith("/admin/data-health");
  return pathname === item.href;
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
  { match: (p) => p.startsWith("/preparation/syllabus"), en: "Syllabus", gu: "અભ્યાસક્રમ" },
  { match: (p) => p.startsWith("/preparation/papers"), en: "Previous Papers", gu: "અગાઉના પેપરો" },
  { match: (p) => p.startsWith("/preparation"), en: "Preparation", gu: "તૈયારી" },
  { match: (p) => p.startsWith("/updates/"), en: "Updates", gu: "અપડેટ્સ" },
  { match: (p) => p === "/updates", en: "Latest Updates", gu: "તાજા અપડેટ્સ" },
  { match: (p) => p === "/me/applications", en: "My Applications", gu: "મારી અરજીઓ" },
  { match: (p) => p === "/me/saved", en: "Saved Resources", gu: "સાચવેલા સંસાધનો" },
  { match: (p) => p === "/me/notifications", en: "Notifications", gu: "સૂચનાઓ" },
  { match: (p) => p === "/me/profile", en: "Profile", gu: "પ્રોફાઇલ" },
  { match: (p) => p === "/me/documents", en: "Document Checklist", gu: "દસ્તાવેજ ચેકલિસ્ટ" },
  { match: (p) => p === "/settings", en: "Settings", gu: "સેટિંગ્સ" },
  { match: (p) => p.startsWith("/admin/data-health"), en: "Data Health", gu: "ડેટા હેલ્થ" },
  { match: (p) => p === "/dashboard", en: "Overview", gu: "ઝાંખી" },
];

export function resolveBreadcrumbLabel(
  pathname: string,
  locale: "en" | "gu"
): string {
  const found = BREADCRUMB_RULES.find((r) => r.match(pathname));
  if (found) return locale === "gu" ? found.gu : found.en;
  return locale === "gu" ? "ઝાંખી" : "Overview";
}
