import { and, count, desc, eq, gte, gt, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "../../../../lib/auth";
import { getIslamicCalendar } from "../../../../lib/islamic-calendar";
import { getPrayerDate, getPrayerTimes, parsePrayerTime } from "../../../../lib/prayer-times";
import { db } from "../../../../lib/db";
import {
  dhikrLogs,
  fastingRecords,
  notifications,
  notificationPreferences,
  quranProgress,
  webinarRegistrations,
  webinars,
} from "../../../../src/db/schema";

export const dynamic = "force-dynamic";

const DEFAULT_PREFERENCES = {
  prayerReminders: false,
  quranReminders: false,
  dhikrReminders: false,
  fastingReminders: false,
  webinarReminders: false,
  announcements: false,
  browserNotifications: false,
  dailyReminderTime: "20:00",
};

function localClock(timezone, date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function isReminderTime(timezone, reminderTime, now) {
  return localClock(timezone, now) >= reminderTime;
}

function makeNotification(userId, category, dedupeKey, title, body, link) {
  return { userId, category, dedupeKey, title, body, link };
}

async function buildDueNotifications(session, preferences, now) {
  const due = [];
  const timezone = session.timezone || "Asia/Bishkek";
  const today = getPrayerDate(timezone, now);
  const dailyTimeReached = isReminderTime(timezone, preferences.dailyReminderTime, now);

  if (preferences.prayerReminders || preferences.fastingReminders) {
    const prayerData = await getPrayerTimes(session.city, today);
    const prayerChecks = [
      ["Fajr", "prayer", "Prayer time reminder", 10],
      ["Dhuhr", "prayer", "Prayer time reminder", 10],
      ["Asr", "prayer", "Prayer time reminder", 10],
      ["Maghrib", "prayer", "Prayer time reminder", 10],
      ["Isha", "prayer", "Prayer time reminder", 10],
    ];

    if (preferences.prayerReminders) {
      for (const [name, category, title, minutes] of prayerChecks) {
        const prayerTime = parsePrayerTime(today, prayerData.timings[name]);
        const difference = prayerTime?.getTime() - now.getTime();
        if (difference >= 0 && difference <= minutes * 60 * 1000) {
          const minutesUntil = Math.max(1, Math.ceil(difference / 60000));
          due.push(makeNotification(
            session.id,
            category,
            `prayer:${today}:${name}`,
            title,
            `${name} begins in about ${minutesUntil} minutes.`,
            "/prayers"
          ));
        }
      }
    }

    if (preferences.fastingReminders) {
      const calendar = await getIslamicCalendar();
      const isRamadan = calendar.days.some((day) => day.isoDate === today);
      if (isRamadan) {
        for (const [name, label] of [["Fajr", "Suhoor ends"], ["Maghrib", "Iftar"]]) {
          const prayerTime = parsePrayerTime(today, prayerData.timings[name]);
          const difference = prayerTime?.getTime() - now.getTime();
          if (difference >= 0 && difference <= 30 * 60 * 1000) {
            const minutesUntil = Math.max(1, Math.ceil(difference / 60000));
            due.push(makeNotification(
              session.id,
              "fasting",
              `fasting:${today}:${label.toLowerCase().replace(/\s/g, "-")}`,
              `${label} reminder`,
              `${label} is in about ${minutesUntil} minutes.`,
              "/fasting"
            ));
          }
        }
      }
    }
  }

  if (dailyTimeReached && preferences.quranReminders) {
    const [reading] = await db
      .select({ id: quranProgress.id })
      .from(quranProgress)
      .where(and(eq(quranProgress.userId, session.id), eq(quranProgress.readingDate, today)))
      .limit(1);
    if (!reading) {
      due.push(makeNotification(
        session.id,
        "quran",
        `quran:${today}`,
        "Quran reading reminder",
        "Take a moment for today's Quran reading.",
        "/quran"
      ));
    }
  }

  if (dailyTimeReached && preferences.dhikrReminders) {
    const [log] = await db
      .select({ id: dhikrLogs.id })
      .from(dhikrLogs)
      .where(and(
        eq(dhikrLogs.userId, session.id),
        eq(dhikrLogs.logDate, today),
        gt(dhikrLogs.count, 0)
      ))
      .limit(1);
    if (!log) {
      due.push(makeNotification(
        session.id,
        "dhikr",
        `dhikr:${today}`,
        "Dhikr reminder",
        "Take a quiet moment for today's Dhikr.",
        "/dhikr"
      ));
    }
  }

  if (dailyTimeReached && preferences.fastingReminders) {
    const [record] = await db
      .select({ id: fastingRecords.id })
      .from(fastingRecords)
      .where(and(
        eq(fastingRecords.userId, session.id),
        eq(fastingRecords.fastingDate, today),
        eq(fastingRecords.completed, true)
      ))
      .limit(1);
    if (!record) {
      due.push(makeNotification(
        session.id,
        "fasting",
        `fasting-log:${today}`,
        "Fasting tracker reminder",
        "Update today's fasting record if it applies to you.",
        "/fasting"
      ));
    }
  }

  if (preferences.webinarReminders) {
    const registrations = await db
      .select({
        id: webinars.id,
        title: webinars.title,
        startsAt: webinars.startsAt,
      })
      .from(webinarRegistrations)
      .innerJoin(webinars, eq(webinarRegistrations.webinarId, webinars.id))
      .where(and(
        eq(webinarRegistrations.userId, session.id),
        isNull(webinars.cancelledAt),
        gt(webinars.startsAt, now)
      ));

    for (const event of registrations) {
      const minutesUntil = (event.startsAt.getTime() - now.getTime()) / 60000;
      const window = minutesUntil <= 60
        ? "1h"
        : minutesUntil > 23 * 60 && minutesUntil <= 24 * 60
          ? "24h"
          : null;
      if (window) {
        due.push(makeNotification(
          session.id,
          "webinar",
          `webinar:${event.id}:${window}`,
          "Upcoming webinar",
          `${event.title} starts in ${window === "1h" ? "about one hour" : "about 24 hours"}.`,
          "/webinars"
        ));
      }
    }
  }

  return due;
}

export async function GET(request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const rawSince = new URL(request.url).searchParams.get("since");
    const sinceDate = rawSince ? new Date(rawSince) : new Date();
    if (Number.isNaN(sinceDate.getTime())) {
      return NextResponse.json({ error: "Invalid notification cursor." }, { status: 400 });
    }
    const clockResult = await db.execute(sql`select now() as now`);
    const checkedAt = new Date(clockResult.rows[0].now);
    const [preferencesRow] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, session.id))
      .limit(1);
    const preferences = { ...DEFAULT_PREFERENCES, ...preferencesRow };
    const due = await buildDueNotifications(session, preferences, new Date());
    if (due.length) {
      const dueValues = sql.join(due.map((item) => sql`(
        ${item.userId}::uuid,
        ${item.category}::notification_category,
        ${item.dedupeKey},
        ${item.title},
        ${item.body},
        ${item.link}::varchar
      )`), sql`,`);
      await db.execute(sql`
        WITH due(user_id, category, dedupe_key, title, body, link) AS (
          VALUES ${dueValues}
        ),
        delivered AS (
          INSERT INTO "notification_deliveries" ("user_id", "dedupe_key")
          SELECT "user_id", "dedupe_key" FROM due
          ON CONFLICT ("user_id", "dedupe_key") DO NOTHING
          RETURNING "user_id", "dedupe_key"
        )
        INSERT INTO "notifications"
          ("user_id", "category", "title", "body", "link", "dedupe_key")
        SELECT due.user_id, due.category, due.title, due.body, due.link, due.dedupe_key
        FROM due
        INNER JOIN delivered USING ("user_id", "dedupe_key")
      `);
    }
    const [[unreadRow], recentNotifications] = await Promise.all([
      db
        .select({ value: count() })
        .from(notifications)
        .where(and(
          eq(notifications.userId, session.id),
          isNull(notifications.readAt)
        )),
      db
        .select({
          id: notifications.id,
          category: notifications.category,
          title: notifications.title,
          body: notifications.body,
          link: notifications.link,
        })
        .from(notifications)
        .where(and(
          eq(notifications.userId, session.id),
          gte(notifications.createdAt, sinceDate)
        ))
        .orderBy(desc(notifications.createdAt))
        .limit(50),
    ]);

    return NextResponse.json({
      unreadCount: Number(unreadRow.value),
      checkedAt: checkedAt.toISOString(),
      created: recentNotifications.map((notification) => ({
        ...notification,
        browserNotificationsEnabled: preferences.browserNotifications,
      })),
    });
  } catch (error) {
    console.error("Notification polling failed:", error);
    return NextResponse.json(
      { error: "Unable to check notifications. Please try again later." },
      { status: 502 }
    );
  }
}
