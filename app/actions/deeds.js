"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { charityEntries, deeds } from "../../src/db/schema";

const CATEGORIES = [
  "helping",
  "charity",
  "kindness",
  "family",
  "knowledge",
  "worship",
  "other",
];

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function refreshDeeds() {
  revalidatePath("/deeds");
  revalidatePath("/");
}

export async function createDeed(input) {
  const session = await requireAuth();
  const category = String(input.category || "");
  const description = String(input.description || "").trim();
  const deedDate = String(input.deedDate || "");

  if (!CATEGORIES.includes(category)) return { error: "Select a valid deed category." };
  if (description.length < 1 || description.length > 500) {
    return { error: "Description must be between 1 and 500 characters." };
  }
  if (!isValidDate(deedDate)) return { error: "Select a valid date." };

  const [record] = await db
    .insert(deeds)
    .values({
      userId: session.id,
      category,
      description,
      notes: String(input.notes || "").trim().slice(0, 1000) || null,
      deedDate,
    })
    .returning();

  refreshDeeds();
  return { success: true, record };
}

export async function updateDeed(id, input) {
  const session = await requireAuth();
  const category = String(input.category || "");
  const description = String(input.description || "").trim();
  const deedDate = String(input.deedDate || "");

  if (!CATEGORIES.includes(category)) return { error: "Select a valid deed category." };
  if (description.length < 1 || description.length > 500) {
    return { error: "Description must be between 1 and 500 characters." };
  }
  if (!isValidDate(deedDate)) return { error: "Select a valid date." };

  const [record] = await db
    .update(deeds)
    .set({
      category,
      description,
      notes: String(input.notes || "").trim().slice(0, 1000) || null,
      deedDate,
      updatedAt: new Date(),
    })
    .where(and(eq(deeds.id, id), eq(deeds.userId, session.id)))
    .returning();

  if (!record) return { error: "Deed record not found." };
  refreshDeeds();
  return { success: true, record };
}

export async function deleteDeed(id) {
  const session = await requireAuth();
  const [record] = await db
    .delete(deeds)
    .where(and(eq(deeds.id, id), eq(deeds.userId, session.id)))
    .returning({ id: deeds.id });

  if (!record) return { error: "Deed record not found." };
  refreshDeeds();
  return { success: true };
}

function validateDonation(input) {
  const amountText = String(input.amount || "").trim();
  const amount = Number(amountText);
  const currency = String(input.currency || "").trim().toUpperCase();
  const donationDate = String(input.donationDate || "");

  if (!/^(?:\d{1,12})(?:\.\d{1,2})?$/.test(amountText) || !Number.isFinite(amount) || amount <= 0) {
    return { error: "Enter a positive amount with up to two decimal places." };
  }
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Enter a valid 3-letter currency code." };
  if (!isValidDate(donationDate)) return { error: "Select a valid donation date." };

  return {
    value: {
      amount: amount.toFixed(2),
      currency,
      donationDate,
      description: String(input.description || "").trim().slice(0, 500) || null,
    },
  };
}

export async function createDonation(input) {
  const session = await requireAuth();
  const validation = validateDonation(input);
  if (validation.error) return validation;

  const [record] = await db
    .insert(charityEntries)
    .values({ userId: session.id, ...validation.value })
    .returning();

  refreshDeeds();
  return { success: true, record };
}

export async function updateDonation(id, input) {
  const session = await requireAuth();
  const validation = validateDonation(input);
  if (validation.error) return validation;

  const [record] = await db
    .update(charityEntries)
    .set({ ...validation.value, updatedAt: new Date() })
    .where(and(eq(charityEntries.id, id), eq(charityEntries.userId, session.id)))
    .returning();

  if (!record) return { error: "Donation record not found." };
  refreshDeeds();
  return { success: true, record };
}

export async function deleteDonation(id) {
  const session = await requireAuth();
  const [record] = await db
    .delete(charityEntries)
    .where(and(eq(charityEntries.id, id), eq(charityEntries.userId, session.id)))
    .returning({ id: charityEntries.id });

  if (!record) return { error: "Donation record not found." };
  refreshDeeds();
  return { success: true };
}
