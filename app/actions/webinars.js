"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { webinarRegistrations, webinars } from "../../src/db/schema";

export async function registerForWebinar(webinarId) {
  const session = await requireAuth();
  const [event] = await db
    .select({ id: webinars.id })
    .from(webinars)
    .where(and(
      eq(webinars.id, webinarId),
      gt(webinars.startsAt, new Date()),
      isNull(webinars.cancelledAt)
    ))
    .limit(1);

  if (!event) return { error: "This webinar is no longer open for registration." };

  const [registration] = await db
    .insert(webinarRegistrations)
    .values({ userId: session.id, webinarId })
    .onConflictDoNothing({
      target: [webinarRegistrations.userId, webinarRegistrations.webinarId],
    })
    .returning({ id: webinarRegistrations.id });

  if (!registration) return { error: "You are already registered for this webinar." };
  revalidatePath("/webinars");
  return { success: true };
}

export async function cancelWebinarRegistration(webinarId) {
  const session = await requireAuth();
  const [registration] = await db
    .delete(webinarRegistrations)
    .where(and(
      eq(webinarRegistrations.userId, session.id),
      eq(webinarRegistrations.webinarId, webinarId)
    ))
    .returning({ id: webinarRegistrations.id });

  if (!registration) return { error: "Registration not found." };
  revalidatePath("/webinars");
  return { success: true };
}
