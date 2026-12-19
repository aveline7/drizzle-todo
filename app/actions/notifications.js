"use server";

import { and, eq, inArray, isNull, not } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import {
  notificationPreferences,
  notifications,
} from "../../src/db/schema";

const PREFERENCE_FIELDS = [
  "prayerReminders",
  "quranReminders",
  "dhikrReminders",
  "fastingReminders",
  "webinarReminders",
  "announcements",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function saveNotificationPreferences(input) {
  const session = await requireAuth();
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Submit valid notification preferences." };
  }
  if (PREFERENCE_FIELDS.some((field) => typeof input[field] !== "boolean")) {
    return { error: "Choose an enabled or disabled value for each notification type." };
  }
  const dailyReminderTime = String(input.dailyReminderTime || "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(dailyReminderTime)) {
    return { error: "Choose a valid daily reminder time." };
  }

  await db
    .insert(notificationPreferences)
    .values({
      userId: session.id,
      prayerReminders: input.prayerReminders,
      quranReminders: input.quranReminders,
      dhikrReminders: input.dhikrReminders,
      fastingReminders: input.fastingReminders,
      webinarReminders: input.webinarReminders,
      announcements: input.announcements,
      dailyReminderTime,
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        prayerReminders: input.prayerReminders,
        quranReminders: input.quranReminders,
        dhikrReminders: input.dhikrReminders,
        fastingReminders: input.fastingReminders,
        webinarReminders: input.webinarReminders,
        announcements: input.announcements,
        dailyReminderTime,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/settings");
  return { success: true };
}

export async function setBrowserNotificationsEnabled(enabled) {
  const session = await requireAuth();
  if (typeof enabled !== "boolean") return { error: "Choose a valid browser notification setting." };

  await db
    .insert(notificationPreferences)
    .values({ userId: session.id, browserNotifications: enabled })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: { browserNotifications: enabled, updatedAt: new Date() },
    });

  revalidatePath("/settings");
  return { success: true };
}

export async function markNotificationRead(notificationId) {
  const session = await requireAuth();
  if (typeof notificationId !== "string" || !UUID_PATTERN.test(notificationId)) {
    return { error: "Invalid notification." };
  }
  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(
      eq(notifications.id, notificationId),
      eq(notifications.userId, session.id),
      isNull(notifications.readAt)
    ))
    .returning({ id: notifications.id });

  revalidatePath("/notifications");
  return { success: true, updated: Boolean(updated) };
}

export async function markAllNotificationsRead() {
  const session = await requireAuth();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(
      eq(notifications.userId, session.id),
      isNull(notifications.readAt)
    ));

  revalidatePath("/notifications");
  return { success: true };
}

export async function deleteNotifications(notificationIds) {
  const session = await requireAuth();
  if (
    !Array.isArray(notificationIds) ||
    notificationIds.length < 1 ||
    notificationIds.length > 100 ||
    notificationIds.some((id) => typeof id !== "string" || !UUID_PATTERN.test(id))
  ) {
    return { error: "Select one or more valid notifications." };
  }
  await db
    .delete(notifications)
    .where(and(
      eq(notifications.userId, session.id),
      inArray(notifications.id, notificationIds)
    ));

  revalidatePath("/notifications");
  return { success: true };
}

export async function deleteAllReadNotifications() {
  const session = await requireAuth();
  await db
    .delete(notifications)
    .where(and(
      eq(notifications.userId, session.id),
      not(isNull(notifications.readAt))
    ));

  revalidatePath("/notifications");
  return { success: true };
}
