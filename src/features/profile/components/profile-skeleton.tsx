import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";

function Block({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-muted ${className}`} aria-hidden="true" />;
}

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading profile">
      {[0, 1, 2].map((i) => (
        <Frame key={i}>
          <FrameHeader>
            <Block className="h-5 w-48" />
            <Block className="h-4 w-full max-w-md" />
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            <Block className="h-4 w-full" />
            <Block className="h-4 w-5/6" />
            <Block className="h-4 w-2/3" />
            <Block className="h-11 w-36" />
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}
