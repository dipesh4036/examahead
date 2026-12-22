import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import { isEmergencyUnpublished } from "@/server/repositories/recruitment-repository";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.AUTH_URL ?? "https://examahead.in").replace(/\/+$/, "");

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/jobs",
    "/updates",
    "/exams",
    "/exams/calendar",
    "/preparation",
    "/preparation/syllabus",
    "/preparation/papers",
    "/privacy-policy",
    "/terms-and-conditions",
    "/disclaimer",
    "/copyright-policy",
    "/contact",
    "/report-incorrect-information",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === "" || route === "/jobs" || route === "/updates" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/jobs" ? 0.9 : 0.7,
  }));

  if (!isDatabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const [recruitments, exams] = await Promise.all([
      prisma.recruitment.findMany({
        select: {
          slug: true,
          updatedAt: true,
          fieldEvidenceJson: true,
          authority: { select: { code: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 200,
      }),
      prisma.exam.findMany({
        select: { slug: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const jobEntries: MetadataRoute.Sitemap = recruitments
      .filter(
        (r) =>
          !isSourceRestrictedFromPublicApi(r.authority.code) &&
          !isEmergencyUnpublished(r.fieldEvidenceJson)
      )
      .map((r) => ({
        url: `${baseUrl}/jobs/${r.slug}`,
        lastModified: r.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
      }));

    const examEntries: MetadataRoute.Sitemap = exams.map((e) => ({
      url: `${baseUrl}/exams/${e.slug}`,
      lastModified: e.createdAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...jobEntries, ...examEntries];
  } catch {
    return staticRoutes;
  }
}
