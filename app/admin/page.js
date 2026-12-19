import { and, asc, count, desc, eq, gt, gte, isNull, sql } from "drizzle-orm";
import { requireAdmin } from "../../lib/auth";
import { db } from "../../lib/db";
import {
  deeds,
  dhikrLogs,
  fastingRecords,
  journalEntries,
  learningMaterials,
  prayers,
  quranProgress,
  systemAnnouncements,
  users,
  webinarRegistrations,
  webinars,
} from "../../src/db/schema";
import AdminContentManager from "../../src/components/admin/AdminContentManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Dashboard — QALB" };

export default async function AdminPage() {
  const session = await requireAdmin();
  const clockResult = await db.execute(sql`select now() as now`);
  const now = new Date(clockResult.rows[0].now);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    [userCount],
    [publishedLessonCount],
    [scheduledWebinarCount],
    [prayerActivity],
    [quranActivity],
    [dhikrActivity],
    [fastingActivity],
    [deedActivity],
    [journalActivity],
    [registrationActivity],
    accountList,
    materials,
    events,
    announcements,
  ] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(learningMaterials).where(eq(learningMaterials.published, true)),
    db.select({ value: count() }).from(webinars).where(and(gt(webinars.startsAt, now), isNull(webinars.cancelledAt))),
    db.select({ value: count() }).from(prayers).where(gte(prayers.completedAt, weekAgo)),
    db.select({ value: count() }).from(quranProgress).where(gte(quranProgress.createdAt, weekAgo)),
    db.select({ value: count() }).from(dhikrLogs).where(gte(dhikrLogs.createdAt, weekAgo)),
    db.select({ value: count() }).from(fastingRecords).where(gte(fastingRecords.createdAt, weekAgo)),
    db.select({ value: count() }).from(deeds).where(gte(deeds.createdAt, weekAgo)),
    db.select({ value: count() }).from(journalEntries).where(gte(journalEntries.createdAt, weekAgo)),
    db.select({ value: count() }).from(webinarRegistrations).where(gte(webinarRegistrations.registeredAt, weekAgo)),
    db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    }).from(users).orderBy(desc(users.createdAt)).limit(100),
    db.select().from(learningMaterials).orderBy(asc(learningMaterials.title)),
    db.select().from(webinars).orderBy(asc(webinars.startsAt)),
    db.select().from(systemAnnouncements).orderBy(desc(systemAnnouncements.createdAt)).limit(20),
  ]);

  const activityLast7Days = [
    prayerActivity,
    quranActivity,
    dhikrActivity,
    fastingActivity,
    deedActivity,
    journalActivity,
    registrationActivity,
  ].reduce((total, row) => total + Number(row.value), 0);

  return (
    <AdminContentManager
      userName={session.name}
      stats={{
        users: Number(userCount.value),
        publishedLessons: Number(publishedLessonCount.value),
        scheduledWebinars: Number(scheduledWebinarCount.value),
        activityLast7Days,
      }}
      users={accountList}
      initialMaterials={materials}
      initialWebinars={events}
      initialAnnouncements={announcements}
    />
  );
}
