import { UiPreferencesProvider } from "@/features/dashboard/context/ui-preferences-context";

export default function AuthGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <UiPreferencesProvider>{children}</UiPreferencesProvider>;
}
