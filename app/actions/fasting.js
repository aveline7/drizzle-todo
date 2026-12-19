"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { fastingRecords } from "../../src/db/schema";

const TYPES = ["ramadan", "voluntary", "qada"];

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

export async function createFastingRecord(input) {
  const session = await requireAuth();
  const fastingDate = String(input.fastingDate || "");
  const fastingType = String(input.fastingType || "");

  if (!validDate(fastingDate)) return { error: "Select a valid fasting date." };
  if (!TYPES.includes(fastingType)) return { error: "Select a valid fasting type." };

  const [existing] = await db
    .select({ id: fastingRecords.id })
    .from(fastingRecords)
    .where(and(
      eq(fastingRecords.userId, session.id),
      eq(fastingRecords.fastingDate, fastingDate)
    ))
    .limit(1);

  if (existing) {
    return { error: "A fasting record already exists for this date." };
  }

  const [created] = await db
    .insert(fastingRecords)
    .values({
      userId: session.id,
      fastingDate,
      fastingType,
      completed: input.completed !== false,
      notes: String(input.notes || "").trim().slice(0, 1000) || null,
    })
    .returning();

  revalidatePath("/fasting");
  revalidatePath("/");
  return { success: true, record: created };
}

export async function updateFastingRecord(id, input) {
  const session = await requireAuth();
  const fastingDate = String(input.fastingDate || "");
  const fastingType = String(input.fastingType || "");

  if (!validDate(fastingDate)) return { error: "Select a valid fasting date." };
  if (!TYPES.includes(fastingType)) return { error: "Select a valid fasting type." };

  const [existing] = await db
    .select({ id: fastingRecords.id })
    .from(fastingRecords)
    .where(and(
      eq(fastingRecords.id, id),
      eq(fastingRecords.userId, session.id)
    ))
    .limit(1);

  if (!existing) return { error: "Fasting record not found." };

  try {
    const [updated] = await db
      .update(fastingRecords)
      .set({
        fastingDate,
        fastingType,
        completed: input.completed !== false,
        notes: String(input.notes || "").trim().slice(0, 1000) || null,
        updatedAt: new Date(),
      })
      .where(and(
        eq(fastingRecords.id, id),
        eq(fastingRecords.userId, session.id)
      ))
      .returning();

    revalidatePath("/fasting");
    revalidatePath("/");
    return { success: true, record: updated };
  } catch {
    return { error: "A fasting record already exists for this date." };
  }
}

export async function deleteFastingRecord(id) {
  const session = await requireAuth();
  const [deleted] = await db
    .delete(fastingRecords)
    .where(and(
      eq(fastingRecords.id, id),
      eq(fastingRecords.userId, session.id)
    ))
    .returning({ id: fastingRecords.id });

  if (!deleted) return { error: "Fasting record not found." };

  revalidatePath("/fasting");
  revalidatePath("/");
  return { success: true };
}
