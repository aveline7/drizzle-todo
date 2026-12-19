"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { quranProgress } from "../../src/db/schema";

function validateSession(input, surahList) {
  const surahNumber = Number(input.surahNumber);
  const startingAyah = Number(input.startingAyah);
  const endingAyah = Number(input.endingAyah);
  const surah = surahList.find((item) => item.number === surahNumber);

  if (!surah) return { error: "Select a valid Surah." };
  if (!Number.isInteger(startingAyah) || startingAyah < 1) {
    return { error: "Starting Ayah must be a positive number." };
  }
  if (!Number.isInteger(endingAyah) || endingAyah < startingAyah) {
    return { error: "Ending Ayah must be at or after the starting Ayah." };
  }
  if (endingAyah > surah.versesCount) {
    return { error: `This Surah has ${surah.versesCount} Ayahs.` };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.readingDate)) {
    return { error: "Select a valid reading date." };
  }

  return {
    value: {
      surahNumber,
      surahName: surah.name,
      surahNameArabic: surah.arabicName,
      startingAyah,
      endingAyah,
      readingDate: input.readingDate,
      notes: String(input.notes ?? "").trim().slice(0, 1000) || null,
      completed: Boolean(input.completed),
    },
  };
}

export async function createQuranReading(input, surahList) {
  const session = await requireAuth();
  const validation = validateSession(input, surahList);
  if (validation.error) return validation;

  try {
    await db.insert(quranProgress).values({
      userId: session.id,
      ...validation.value,
    });
  } catch {
    return { error: "We could not save this reading session." };
  }

  revalidatePath("/quran");
  return { success: true };
}

export async function updateQuranReading(id, input, surahList) {
  const session = await requireAuth();
  const validation = validateSession(input, surahList);
  if (validation.error) return validation;

  const [updated] = await db
    .update(quranProgress)
    .set({ ...validation.value, updatedAt: new Date() })
    .where(and(eq(quranProgress.id, id), eq(quranProgress.userId, session.id)))
    .returning({ id: quranProgress.id });

  if (!updated) return { error: "Reading record not found." };

  revalidatePath("/quran");
  return { success: true };
}

export async function deleteQuranReading(id) {
  const session = await requireAuth();
  const [deleted] = await db
    .delete(quranProgress)
    .where(and(eq(quranProgress.id, id), eq(quranProgress.userId, session.id)))
    .returning({ id: quranProgress.id });

  if (!deleted) return { error: "Reading record not found." };

  revalidatePath("/quran");
  return { success: true };
}
