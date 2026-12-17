import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Geometric Gujarat stepwell-inspired architectural linework.
 * Used selectively in welcome headers, auth panels, and landing sections.
 * Crisp vector geometry — never a decorative sketch or tourism poster.
 */
export function StepwellArchMotif({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {/* Outer stepped gallery frame */}
      <path
        d="M16 112V44C16 24.1177 32.1177 8 52 8H188C207.882 8 224 24.1177 224 44V112"
        className="stroke-border"
        strokeWidth="1"
      />
      {/* Mid recessed stepwell tier */}
      <path
        d="M44 112V54C44 37.4315 57.4315 24 74 24H166C182.569 24 196 37.4315 196 54V112"
        className="stroke-border"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Inner sanctum arch */}
      <path
        d="M72 112V64C72 50.7452 82.7452 40 96 40H144C157.255 40 168 50.7452 168 64V112"
        className="stroke-primary"
        strokeWidth="1.25"
        strokeOpacity="0.55"
      />
      {/* Stepped descent / ascent datum lines */}
      <path
        d="M8 112H232M32 96H208M58 80H182"
        className="stroke-border"
        strokeWidth="1"
      />
      {/* Central axis tick */}
      <path
        d="M120 40V112"
        className="stroke-primary"
        strokeWidth="1"
        strokeOpacity="0.4"
        strokeDasharray="2 4"
      />
    </svg>
  );
}
