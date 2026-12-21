import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { logEvent } from "@/lib/logger";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

export const reportSubmissionSchema = z.object({
  category: z.enum([
    "INCORRECT_INFO",
    "INCORRECT_ELIGIBILITY_OR_DATES",
    "COPYRIGHT_COMPLAINT",
    "CONTENT_REMOVAL",
    "PRIVACY_COMPLAINT",
    "BROKEN_OFFICIAL_LINK",
  ]),
  recruitmentSlug: z.string().trim().max(120).optional().default(""),
  targetUrl: z.string().trim().max(500).optional().default(""),
  description: z
    .string()
    .trim()
    .min(15, "Please provide at least 15 characters describing the issue.")
    .max(2000),
  contactEmail: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .max(160)
    .optional()
    .or(z.literal("")),
  // Honeypot spam trap — must remain empty
  website: z.string().max(0, "Spam detected").optional().default(""),
});

function getClientKey(request: Request, userId?: string): string {
  if (userId) return `report:user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for") ?? "unknown";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 16);
  return `report:ip:${ipHash}`;
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const session = await auth();
  const rlKey = getClientKey(request, session?.user?.id);
  const rl = await checkDistributedRateLimit(rlKey, 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted. Please try again later." },
      { status: 429 }
    );
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = reportSubmissionSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { category, recruitmentSlug, targetUrl, description } = parsed.data;
  const referenceId = `REQ-${Date.now().toString(36).toUpperCase()}`;

  if (isDatabaseConfigured() && recruitmentSlug) {
    const recruitment = await prisma.recruitment.findUnique({
      where: { slug: recruitmentSlug },
      select: { id: true },
    });

    if (recruitment) {
      const severity =
        category === "COPYRIGHT_COMPLAINT" ||
        category === "CONTENT_REMOVAL" ||
        category === "PRIVACY_COMPLAINT"
          ? "critical"
          : "warning";

      // Store non-PII issue summary only; complainant email is never exposed publicly.
      await prisma.verificationIssue.create({
        data: {
          recruitmentId: recruitment.id,
          field: category,
          severity,
          message: `[${referenceId}] ${description.slice(0, 400)}${targetUrl ? ` (URL: ${targetUrl.slice(0, 120)})` : ""}`,
        },
      });
    }
  }

  logEvent("info", "compliance.report.received", {
    referenceId,
    category,
    hasRecruitmentSlug: Boolean(recruitmentSlug),
    hasTargetUrl: Boolean(targetUrl),
    authenticated: Boolean(session?.user?.id),
  });

  return NextResponse.json(
    {
      ok: true,
      referenceId,
      message:
        "Your request has been logged for review. Complainant details are never published.",
    },
    { status: 201 }
  );
}
