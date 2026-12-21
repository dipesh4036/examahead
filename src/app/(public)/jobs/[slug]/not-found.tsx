import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";

export default function JobNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <h1 className="type-page-heading text-foreground">Recruitment not found</h1>
      <Frame>
        <FramePanel className="flex flex-col gap-4">
          <Alert variant="info">
            <AlertTitle>Unavailable or removed</AlertTitle>
            <AlertDescription>
              The requested recruitment advertisement could not be found.
            </AlertDescription>
          </Alert>
          <div>
            <Link
              href="/jobs"
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Back to Recruitments
            </Link>
          </div>
        </FramePanel>
      </Frame>
    </main>
  );
}
