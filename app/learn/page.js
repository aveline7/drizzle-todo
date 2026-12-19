import { and, asc, eq, inArray } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { learningMaterials, lessonCompletions } from "../../src/db/schema";
import LearningCenter from "../../src/components/learn/LearningCenter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Learning Center — QALB" };

export default async function LearnPage() {
  const session = await requireAuth();
  const materials = await db
    .select()
    .from(learningMaterials)
    .where(eq(learningMaterials.published, true))
    .orderBy(asc(learningMaterials.category), asc(learningMaterials.title));

  const materialIds = materials.map((material) => material.id);
  const completions = materialIds.length
    ? await db
      .select({ materialId: lessonCompletions.materialId })
      .from(lessonCompletions)
      .where(and(
        eq(lessonCompletions.userId, session.id),
        inArray(lessonCompletions.materialId, materialIds)
      ))
    : [];

  return (
    <LearningCenter
      userName={session.name}
      materials={materials.map((material) => ({
        id: material.id,
        category: material.category,
        title: material.title,
        description: material.description,
        content: material.content,
        sourceTitle: material.sourceTitle,
        sourceUrl: material.sourceUrl,
      }))}
      completedIds={completions.map((completion) => completion.materialId)}
    />
  );
}
