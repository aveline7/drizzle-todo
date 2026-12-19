"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { dhikrCustomEntries, dhikrLogs } from "../../src/db/schema";

import { bishkekDate } from "../../lib/dates";

export async function incrementDhikr(input) {
  const session = await requireAuth();
  const phraseKey = String(input.phraseKey || "").trim().slice(0, 160);
  const arabicText = String(input.arabicText || "").trim().slice(0, 2000);
  const targetCount = Number(input.targetCount);

  if (!phraseKey || !arabicText) return { error: "Dhikr information is incomplete." };
  if (!Number.isInteger(targetCount) || targetCount < 1) {
    return { error: "Target must be a positive number." };
  }

  const logDate = bishkekDate();
  const [existing] = await db
    .select()
    .from(dhikrLogs)
    .where(and(
      eq(dhikrLogs.userId, session.id),
      eq(dhikrLogs.logDate, logDate),
      eq(dhikrLogs.phraseKey, phraseKey)
    ))
    .limit(1);

  const nextCount = (existing?.count || 0) + 1;
  if (existing) {
    await db
      .update(dhikrLogs)
      .set({
        count: nextCount,
        targetCount,
        completed: nextCount >= targetCount,
        arabicText,
        transliteration: input.transliteration ? String(input.transliteration).trim().slice(0, 255) : null,
        translation: input.translation ? String(input.translation).trim().slice(0, 2000) : null,
        updatedAt: new Date(),
      })
      .where(and(
        eq(dhikrLogs.id, existing.id),
        eq(dhikrLogs.userId, session.id)
      ));
  } else {
    await db.insert(dhikrLogs).values({
      userId: session.id,
      phraseKey,
      arabicText,
      transliteration: input.transliteration ? String(input.transliteration).trim().slice(0, 255) : null,
      translation: input.translation ? String(input.translation).trim().slice(0, 2000) : null,
      targetCount,
      count: 1,
      logDate,
      completed: targetCount <= 1,
    });
  }

  revalidatePath("/dhikr");
  revalidatePath("/");
  return { success: true, count: nextCount };
}

export async function resetDhikr(phraseKey) {
  const session = await requireAuth();
  const logDate = bishkekDate();

  await db
    .update(dhikrLogs)
    .set({ count: 0, completed: false, updatedAt: new Date() })
    .where(and(
      eq(dhikrLogs.userId, session.id),
      eq(dhikrLogs.logDate, logDate),
      eq(dhikrLogs.phraseKey, String(phraseKey))
    ));

  revalidatePath("/dhikr");
  revalidatePath("/");
  return { success: true };
}

export async function createCustomDhikr(input) {
  const session = await requireAuth();
  const arabicText = String(input.arabicText || "").trim();
  const targetCount = Number(input.targetCount);

  if (!arabicText) return { error: "Arabic Dhikr text is required." };
  if (!Number.isInteger(targetCount) || targetCount < 1) {
    return { error: "Target must be a positive number." };
  }

  const [created] = await db
    .insert(dhikrCustomEntries)
    .values({
      userId: session.id,
      arabicText,
      transliteration: String(input.transliteration || "").trim().slice(0, 255) || null,
      translation: String(input.translation || "").trim() || null,
      targetCount,
    })
    .returning();

  revalidatePath("/dhikr");
  return { success: true, entry: created };
}

export async function deleteCustomDhikr(id) {
  const session = await requireAuth();
  const [deleted] = await db
    .delete(dhikrCustomEntries)
    .where(and(
      eq(dhikrCustomEntries.id, id),
      eq(dhikrCustomEntries.userId, session.id)
    ))
    .returning({ id: dhikrCustomEntries.id });

  if (!deleted) return { error: "Custom Dhikr not found." };
  revalidatePath("/dhikr");
  return { success: true };
}
