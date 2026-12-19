"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { journalEntries } from "../../src/db/schema";

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validate(input) {
  const title = String(input.title || "").trim();
  const content = String(input.content || "").trim();
  const entryDate = String(input.entryDate || "");
  const moodTag = String(input.moodTag || "").trim().slice(0, 50) || null;

  if (!title || title.length > 200) return { error: "Title is required (200 characters max)." };
  if (!content || content.length > 20000) return { error: "Entry content is required (20,000 characters max)." };
  if (!validDate(entryDate)) return { error: "Select a valid journal date." };
  return { value: { title, content, entryDate, moodTag } };
}

export async function createJournalEntry(input) {
  const session = await requireAuth();
  const result = validate(input);
  if (result.error) return result;

  const [entry] = await db
    .insert(journalEntries)
    .values({ userId: session.id, ...result.value })
    .returning();
  revalidatePath("/journal");
  return { success: true, entry };
}

export async function updateJournalEntry(id, input) {
  const session = await requireAuth();
  const result = validate(input);
  if (result.error) return result;

  const [entry] = await db
    .update(journalEntries)
    .set({ ...result.value, updatedAt: new Date() })
    .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, session.id)))
    .returning();

  if (!entry) return { error: "Journal entry not found." };
  revalidatePath("/journal");
  return { success: true, entry };
}

export async function deleteJournalEntry(id) {
  const session = await requireAuth();
  const [entry] = await db
    .delete(journalEntries)
    .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, session.id)))
    .returning({ id: journalEntries.id });

  if (!entry) return { error: "Journal entry not found." };
  revalidatePath("/journal");
  return { success: true };
}
