import type { MaterialExamOption } from "@/features/materials/i18n";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

export async function listMaterialsCatalogExams(): Promise<
  MaterialExamOption[]
> {
  if (!isDatabaseConfigured()) return [];
  const rows = await prisma.exam.findMany({
    select: {
      id: true,
      title: true,
      stages: {
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
    },
    orderBy: { title: "asc" },
    take: 100,
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    stages: r.stages.map((s) => ({ id: s.id, name: s.name })),
  }));
}
