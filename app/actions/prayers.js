"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { prayers } from "../../src/db/schema";

const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

export async function togglePrayer(prayerName, prayerDate) {
  const session = await requireAuth();
  if (!PRAYER_NAMES.includes(prayerName)) {
    return { error: "Invalid prayer name." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(prayerDate)) {
    return { error: "Invalid prayer date." };
  }

  const filter = and(
    eq(prayers.userId, session.id),
    eq(prayers.prayerDate, prayerDate),
    eq(prayers.prayerName, prayerName)
  );
  const [existing] = await db.select({ id: prayers.id }).from(prayers).where(filter).limit(1);

  if (existing) {
    await db.delete(prayers).where(eq(prayers.id, existing.id));
  } else {
    await db.insert(prayers).values({
      userId: session.id,
      prayerDate,
      prayerName,
    });
  }

  revalidatePath("/");
  revalidatePath("/prayers");
  return { success: true };
}
