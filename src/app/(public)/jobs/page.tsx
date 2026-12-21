import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jobs",
  description: "Gujarat government recruitment listings.",
};

export default function JobsPage() {
  return (
    <main>
      <h1 className="type-page-heading text-foreground">Jobs</h1>
    </main>
  );
}
