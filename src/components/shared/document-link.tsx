import * as React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DocumentLinkProps {
  title: string;
  authority: string;
  publishedDate?: string;
  pageRef?: string;
  href: string;
  className?: string;
}

export function DocumentLink({
  title,
  authority,
  publishedDate,
  pageRef,
  href,
  className,
}: DocumentLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group flex min-h-11 items-start justify-between gap-3 rounded-md border border-border bg-card p-3 transition-colors duration-150 hover:border-control-border hover:bg-hover active:bg-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <span className="flex min-w-0 items-start gap-2.5">
        <FileText
          className="mt-0.5 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium text-foreground group-hover:underline">
            {title}
          </span>
          <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span>{authority}</span>
            {publishedDate ? (
              <span className="font-mono tabular-nums">{publishedDate}</span>
            ) : null}
            {pageRef ? <span>{pageRef}</span> : null}
          </span>
        </span>
      </span>
      <ExternalLink
        className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
        aria-hidden="true"
      />
    </a>
  );
}
