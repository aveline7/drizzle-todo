import { eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { notificationPreferences } from "../../src/db/schema";
import NotificationSettings from "../../src/components/settings/NotificationSettings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notification Settings — QALB" };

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

export default async function SettingsPage() {
  const session = await requireAuth();
  const [saved] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, session.id))
    .limit(1);

  return (
    <NotificationSettings
      userName={session.name}
      initialPreferences={{ ...DEFAULT_PREFERENCES, ...saved }}
    />
  );
}
