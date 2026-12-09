import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { SettingsView } from "@/features/workspace/components/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Language, theme, notification, dashboard, and demo data reset settings.",
};

export default function SettingsPage() {
  return (
    <ProtectedGate callbackPath="/settings">
      <SettingsView />
    </ProtectedGate>
  );
}
