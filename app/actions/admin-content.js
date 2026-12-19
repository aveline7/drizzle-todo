"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../lib/auth";
import { db } from "../../lib/db";
import {
  learningMaterials,
  webinars,
} from "../../src/db/schema";

const LEARNING_CATEGORIES = ["quran", "hadith", "seerah", "history", "daily_knowledge"];
const LEARNING_SOURCE_DOMAINS = [
  "quran.com",
  "sunnah.com",
  "yaqeeninstitute.org",
  "britannica.com",
  "islamic-relief.org",
  "seekersguidance.org",
  "islamweb.net",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toBishkekDateTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const localDate = new Date(Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  ));
  if (localDate.toISOString().slice(0, 16) !== `${year}-${month}-${day}T${hour}:${minute}`) {
    return null;
  }
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:00+06:00`);
}

function validateLesson(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Submit valid lesson details." };
  }
  const category = String(input.category || "");
  const title = String(input.title || "").trim();
  const description = String(input.description || "").trim();
  const content = String(input.content || "").trim();
  const sourceTitle = String(input.sourceTitle || "").trim();
  const sourceUrl = String(input.sourceUrl || "").trim();

  if (!LEARNING_CATEGORIES.includes(category)) return { error: "Select a valid category." };
  if (!title || title.length > 200) return { error: "Enter a title (200 characters max)." };
  if (!description || description.length > 1000) return { error: "Enter a description (1000 characters max)." };
  if (!content || content.length > 30000) return { error: "Lesson content is required (30,000 characters max)." };
  if (!sourceTitle || sourceTitle.length > 200) return { error: "Enter the source name." };
  try {
    const url = new URL(sourceUrl);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !LEARNING_SOURCE_DOMAINS.some(
        (domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)
      )
    ) throw new Error();
  } catch {
    return { error: "Use a secure reference from Quran.com, Sunnah.com, Yaqeen Institute, Britannica, Islamic Relief, SeekersGuidance, or IslamWeb." };
  }

  return {
    value: {
      category,
      title,
      description,
      content,
      sourceTitle,
      sourceUrl,
    },
  };
}

function validateWebinar(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Submit valid webinar details." };
  }
  const title = String(input.title || "").trim();
  const description = String(input.description || "").trim();
  const speaker = String(input.speaker || "").trim();
  const startsAt = toBishkekDateTime(String(input.startsAt || ""));
  const registrationUrl = String(input.registrationUrl || "").trim();

  if (!title || title.length > 200) return { error: "Enter an event title (200 characters max)." };
  if (!description || description.length > 3000) return { error: "Enter an event description (3000 characters max)." };
  if (!speaker || speaker.length > 160) return { error: "Enter a speaker name (160 characters max)." };
  if (!startsAt) return { error: "Enter a valid event date and time in Bishkek local time." };
  if (registrationUrl) {
    try {
      if (new URL(registrationUrl).protocol !== "https:") throw new Error();
    } catch {
      return { error: "Registration URL must use HTTPS." };
    }
  }
  return {
    value: {
      title,
      description,
      speaker,
      startsAt,
      timezone: "Asia/Bishkek",
      registrationUrl: registrationUrl || null,
    },
  };
}

export async function createLearningMaterial(input) {
  await requireAdmin();
  const validation = validateLesson(input);
  if (validation.error) return validation;

  const [material] = await db
    .insert(learningMaterials)
    .values({
      ...validation.value,
      published: input.published === true,
    })
    .returning();

  revalidatePath("/learn");
  revalidatePath("/admin");
  return { success: true, material };
}

export async function updateLearningMaterial(id, input) {
  await requireAdmin();
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return { error: "Invalid lesson." };
  const validation = validateLesson(input);
  if (validation.error) return validation;

  const [material] = await db
    .update(learningMaterials)
    .set({
      ...validation.value,
      published: input.published === true,
      updatedAt: new Date(),
    })
    .where(eq(learningMaterials.id, id))
    .returning();
  if (!material) return { error: "Lesson not found." };

  revalidatePath("/learn");
  revalidatePath("/admin");
  return { success: true, material };
}

export async function createWebinar(input) {
  await requireAdmin();
  const validation = validateWebinar(input);
  if (validation.error) return validation;

  const [event] = await db
    .insert(webinars)
    .values(validation.value)
    .returning();

  revalidatePath("/webinars");
  revalidatePath("/admin");
  return { success: true, event };
}

export async function updateWebinar(id, input) {
  await requireAdmin();
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return { error: "Invalid webinar." };
  const validation = validateWebinar(input);
  if (validation.error) return validation;

  const [event] = await db
    .update(webinars)
    .set({ ...validation.value, updatedAt: new Date() })
    .where(and(eq(webinars.id, id), isNull(webinars.cancelledAt)))
    .returning();
  if (!event) return { error: "Scheduled webinar not found or already cancelled." };

  revalidatePath("/webinars");
  revalidatePath("/admin");
  return { success: true, event };
}

export async function cancelWebinar(id) {
  await requireAdmin();
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return { error: "Invalid webinar." };
  const [event] = await db
    .update(webinars)
    .set({ cancelledAt: new Date(), updatedAt: new Date() })
    .where(and(eq(webinars.id, id), isNull(webinars.cancelledAt)))
    .returning({ id: webinars.id });
  if (!event) return { error: "Scheduled webinar not found or already cancelled." };

  revalidatePath("/webinars");
  revalidatePath("/admin");
  return { success: true };
}

export async function createSystemAnnouncement(input) {
  const session = await requireAdmin();
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Submit a valid announcement." };
  }
  const title = String(input.title || "").trim();
  const body = String(input.body || "").trim();
  if (!title || title.length > 200) return { error: "Enter an announcement title (200 characters max)." };
  if (!body || body.length > 3000) return { error: "Enter announcement text (3000 characters max)." };

  const result = await db.execute(sql`
    WITH announcement AS (
      INSERT INTO "system_announcements" ("title", "body", "created_by")
      VALUES (${title}, ${body}, ${session.id})
      RETURNING "id", "title", "body", "created_at"
    ),
    delivery_keys AS (
      INSERT INTO "notification_deliveries" ("user_id", "dedupe_key")
      SELECT
        preferences."user_id",
        'announcement:' || announcement."id"::text
      FROM "notification_preferences" AS preferences
      CROSS JOIN announcement
      WHERE preferences."announcements" = true
      ON CONFLICT ("user_id", "dedupe_key") DO NOTHING
      RETURNING "user_id", "dedupe_key"
    ),
    delivered AS (
      INSERT INTO "notifications"
        ("user_id", "category", "title", "body", "link", "dedupe_key")
      SELECT
        delivery_keys."user_id",
        'announcement',
        announcement."title",
        announcement."body",
        '/notifications',
        delivery_keys."dedupe_key"
      FROM delivery_keys
      CROSS JOIN announcement
      RETURNING "id"
    )
    SELECT
      announcement."id",
      announcement."title",
      announcement."body",
      announcement."created_at",
      (SELECT count(*)::int FROM delivered) AS "delivered_count"
    FROM announcement
  `);
  const [row] = result.rows;
  const announcement = {
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: new Date(row.created_at),
    deliveredCount: Number(row.delivered_count),
  };

  revalidatePath("/notifications");
  revalidatePath("/admin");
  return { success: true, announcement };
}
