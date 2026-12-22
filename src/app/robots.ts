import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.AUTH_URL ?? "https://examahead.in").replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/jobs",
          "/updates",
          "/exams",
          "/preparation",
          "/preparation/syllabus",
          "/preparation/papers",
          "/privacy-policy",
          "/terms-and-conditions",
          "/disclaimer",
          "/copyright-policy",
          "/contact",
          "/report-incorrect-information",
        ],
        disallow: [
          "/admin",
          "/api",
          "/auth",
          "/dashboard",
          "/login",
          "/me",
          "/notifications",
          "/onboarding",
          "/preparation/materials",
          "/settings",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
