import {
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  FileCheck2,
  HelpCircle,
  LayoutDashboard,
  Newspaper,
  Settings,
  type LucideIcon,
} from "lucide-react";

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
  group: "primary" | "workspace" | "support";
  mobilePrimary?: boolean;
  children?: NavSubItem[];
}

export const DASHBOARD_NAV_ITEMS: SidebarNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    labelGu: "ઝાંખી",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "primary",
    mobilePrimary: true,
  },
  {
    id: "discover-jobs",
    label: "Discover Jobs",
    labelGu: "ભરતી શોધો",
    href: "/jobs",
    icon: Briefcase,
    group: "primary",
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
    href: "#latest-updates",
    icon: Newspaper,
    group: "primary",
    mobilePrimary: true,
  },
  {
    id: "exams",
    label: "Exams",
    labelGu: "પરીક્ષાઓ",
    href: "#exam-calendar",
    icon: Calendar,
    group: "primary",
    mobilePrimary: true,
    children: [
      {
        id: "exams-calendar",
        label: "Exam Calendar",
        labelGu: "પરીક્ષા કેલેન્ડર",
        href: "#exam-calendar",
      },
      {
        id: "exams-syllabus",
        label: "Syllabus & PYQs",
        labelGu: "અભ્યાસક્રમ અને PYQ",
        href: "#preparation-overview",
      },
    ],
  },
  {
    id: "preparation",
    label: "Preparation",
    labelGu: "તૈયારી",
    href: "#preparation-overview",
    icon: BookOpen,
    group: "workspace",
  },
  {
    id: "my-applications",
    label: "My Applications",
    labelGu: "મારી અરજીઓ",
    href: "#my-applications",
    icon: FileCheck2,
    group: "workspace",
  },
  {
    id: "saved-jobs",
    label: "Saved Jobs",
    labelGu: "સાચવેલી ભરતી",
    href: "/jobs?saved=1",
    icon: Bookmark,
    group: "workspace",
  },
  {
    id: "notifications",
    label: "Notifications",
    labelGu: "સૂચનાઓ",
    href: "#latest-updates",
    icon: Bell,
    group: "workspace",
  },
  {
    id: "settings",
    label: "Settings",
    labelGu: "સેટિંગ્સ",
    href: "#welcome-section",
    icon: Settings,
    group: "support",
  },
  {
    id: "help",
    label: "Help & Feedback",
    labelGu: "મદદ અને પ્રતિસાદ",
    href: "#welcome-section",
    icon: HelpCircle,
    group: "support",
  },
];
