"use client";

import gsap from "gsap";

/**
 * ExamAhead Motion System
 * - Dashboard interactions: lightweight CSS transitions (150-200ms)
 * - Marketing & showcase reveals: GSAP (300-500ms) with prefers-reduced-motion guard
 */

export const MOTION_TIMINGS = {
  uiFastMs: 150,
  uiBaseMs: 200,
  revealDurationSec: 0.45,
  staggerSec: 0.06,
  easeOut: "power3.out",
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Lightweight GSAP entrance for marketing / showcase elements.
 * Elements remain visible by default; animates only when reduced-motion is off.
 */
export function animateStaggerReveal(
  targets: gsap.TweenTarget,
  options?: { y?: number; duration?: number; stagger?: number }
) {
  if (prefersReducedMotion()) return null;

  return gsap.from(targets, {
    y: options?.y ?? 14,
    opacity: 0,
    duration: options?.duration ?? MOTION_TIMINGS.revealDurationSec,
    stagger: options?.stagger ?? MOTION_TIMINGS.staggerSec,
    ease: MOTION_TIMINGS.easeOut,
    clearProps: "transform,opacity",
  });
}
