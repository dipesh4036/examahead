import { NextResponse } from "next/server";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length > 180) {
    return NextResponse.json({ error: "Invalid recruitment slug" }, { status: 400 });
  }

  const user = await getOptionalSessionUser();
  const rlKey = user?.id
    ? `dashboard-detail:user:${user.id}`
    : `dashboard-detail:ip:${request.headers.get("x-forwarded-for") ?? "anon"}`;
  const rl = await checkDistributedRateLimit(rlKey, 120);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const profile = user?.id ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const recruitment = await getFrontendRecruitmentBySlug(slug, candidateInput);
  if (!recruitment) {
    return NextResponse.json({ error: "Recruitment not found" }, { status: 404 });
  }

  const sanitized = {
    ...recruitment,
    sourceUrl: isSafeHttpUrl(recruitment.sourceUrl) ? recruitment.sourceUrl : "",
    documents: recruitment.documents.filter((d) => isSafeHttpUrl(d.url)),
  };

  return NextResponse.json(
    { recruitment: sanitized },
    { headers: { "Cache-Control": "no-store" } }
  );
}
