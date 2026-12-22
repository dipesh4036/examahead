import Link from "next/link";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export default function UpdateNotFound() {
  return (
    <main className="mx-auto w-full max-w-xl">
      <Frame>
        <FrameHeader>
          <FrameTitle>Update not found</FrameTitle>
          <FrameDescription>
            This notice may have been removed or is not publicly available.
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <Link
            href="/updates"
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:opacity-95"
          >
            Back to Latest Updates
          </Link>
        </FramePanel>
      </Frame>
    </main>
  );
}
