import type { Metadata } from "next";
import { DesignSystemPreview } from "@/features/design-system/design-system-preview";

export const metadata: Metadata = {
  title: "Design System Preview (Internal)",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return <DesignSystemPreview />;
}
