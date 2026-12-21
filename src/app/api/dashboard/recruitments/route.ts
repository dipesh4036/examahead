import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalSessionUser } from "@/lib/dal";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { queryDashboardRecruitments } from "@/server/repositories/dashboard-repository";

const querySchema = z.object({
  tab: z.enum(["latest", "closing_soon", "saved"]).default("latest"),
  q: z.string().max(120).default(""),
  authority: z.string().max(32).default("ALL"),
  qualification: z.enum(["ALL", "graduate", "engineering", "postgraduate", "school"]).default("ALL"),
  statusFilter: z.enum(["open", "all", "closed"]).default("open"),
  sort: z.enum(["newest", "closing_soon", "vacancies"]).default("newest"),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    tab: url.searchParams.get("tab") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    authority: url.searchParams.get("authority") ?? undefined,
    qualification: url.searchParams.get("qualification") ?? undefined,
    statusFilter: url.searchParams.get("statusFilter") ?? undefined,
    sort: url.searchParams.get("sort") ?? undefined,
    offset: url.searchParams.get("offset") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const user = await getOptionalSessionUser();
  const rlKey = user?.id
    ? `dashboard-list:user:${user.id}`
    : `dashboard-list:ip:${request.headers.get("x-forwarded-for") ?? "anon"}`;
  const rl = await checkDistributedRateLimit(rlKey, 120);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const result = await queryDashboardRecruitments({
    ...parsed.data,
    userId: user?.id ?? null,
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
