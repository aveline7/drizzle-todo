"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { learningMaterials, lessonCompletions } from "../../src/db/schema";

export async function toggleLessonCompletion(materialId) {
  const session = await requireAuth();
  const [material] = await db
    .select({ id: learningMaterials.id })
    .from(learningMaterials)
    .where(and(
      eq(learningMaterials.id, materialId),
      eq(learningMaterials.published, true)
    ))
    .limit(1);

  if (!material) return { error: "Lesson not found." };

  const [existing] = await db
    .select({ id: lessonCompletions.id })
    .from(lessonCompletions)
    .where(and(
      eq(lessonCompletions.userId, session.id),
      eq(lessonCompletions.materialId, materialId)
    ))
    .limit(1);

  if (existing) {
    await db
      .delete(lessonCompletions)
      .where(and(
        eq(lessonCompletions.id, existing.id),
        eq(lessonCompletions.userId, session.id)
      ));
    revalidatePath("/learn");
    return { success: true, completed: false };
  }

  await db.insert(lessonCompletions).values({
    userId: session.id,
    materialId,
  }).onConflictDoNothing({
    target: [lessonCompletions.userId, lessonCompletions.materialId],
  });

  revalidatePath("/learn");
  return { success: true, completed: true };
}
