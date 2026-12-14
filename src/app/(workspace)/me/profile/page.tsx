import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { ProfileView } from "@/features/workspace/components/profile-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Aspirant eligibility profile, qualifications, and exam preferences.",
};

export default function ProfilePage() {
  return (
    <ProtectedGate callbackPath="/me/profile">
      <ProfileView />
    </ProtectedGate>
  );
}
