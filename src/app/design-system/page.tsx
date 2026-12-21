import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";

export const metadata: Metadata = {
  title: "ReUI Foundation (Internal)",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return (
    <PageContainer className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title="ExamAhead ReUI Foundation"
        description="Deep Teal semantic tokens with ReUI Frame, Badge, and Alert primitives."
      />
      <Frame>
        <FramePanel className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">Deep Teal</Badge>
          <Badge variant="success">Verified</Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="danger">Closed</Badge>
          <Badge variant="neutral">ReUI Only</Badge>
        </FramePanel>
      </Frame>
    </PageContainer>
  );
}
