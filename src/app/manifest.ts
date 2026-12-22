import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ExamAhead — Gujarat Exam Companion",
    short_name: "ExamAhead",
    description:
      "Independent Gujarat government recruitment summaries, exam dates, and official updates.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F8F7",
    theme_color: "#00675B",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
