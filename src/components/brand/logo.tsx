import * as React from "react";
import { cn } from "@/lib/utils";

export interface ExamAheadLogoProps {
  collapsed?: boolean;
  variant?: "auto" | "light" | "dark" | "mono-dark" | "mono-light";
  showTagline?: boolean;
  className?: string;
}

/**
 * ExamAhead architectural stepwell-portal mark paired with wordmark.
 * Independent academic identity — no government seals or emblems.
 */
export function ExamAheadLogo({
  collapsed = false,
  variant = "auto",
  showTagline = false,
  className,
}: ExamAheadLogoProps) {
  const isMonoDark = variant === "mono-dark";
  const isMonoLight = variant === "mono-light";
  const isDark = variant === "dark";

  const frameFill = isMonoDark
    ? "#202B23"
    : isMonoLight
      ? "transparent"
      : isDark
        ? "#18221D"
        : "var(--primary)";

  const frameStroke = isMonoLight
    ? "#F5F3E8"
    : isDark
      ? "#2C3B32"
      : "none";

  const archStroke = isMonoDark
    ? "#FFFFFF"
    : isMonoLight
      ? "#F5F3E8"
      : isDark
        ? "#ECEAE0"
        : "var(--primary-foreground)";

  const stepStroke = isMonoDark
    ? "#FFFFFF"
    : isMonoLight
      ? "#F5F3E8"
      : isDark
        ? "#C8B07A"
        : "var(--primary)";

  const wordmarkClass = isMonoDark
    ? "text-[#202B23]"
    : isMonoLight
      ? "text-[#F5F3E8]"
      : isDark
        ? "text-[#ECEAE0]"
        : "text-foreground";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="6.5"
          fill={frameFill}
          stroke={frameStroke}
          strokeWidth={frameStroke === "none" ? 0 : 1.25}
        />
        <path
          d="M7 22V12.5C7 9.46243 9.46243 7 12.5 7H19.5C22.5376 7 25 9.46243 25 12.5V22"
          stroke={archStroke}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M10.5 22V15.5H15.5V12.5H20.5"
          stroke={stepStroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 10L20.5 12.5L18 15"
          stroke={stepStroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.5 24.5H25.5"
          stroke={archStroke}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </svg>

      {!collapsed ? (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-sans text-[17px] font-semibold tracking-tight",
              wordmarkClass
            )}
          >
            ExamAhead
          </span>
          {showTagline ? (
            <span className="mt-1 text-[11px] font-normal text-muted-foreground">
              Know what&apos;s next. Prepare better.
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
