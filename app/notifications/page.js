import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { notifications } from "../../src/db/schema";
import NotificationCenter from "../../src/components/notifications/NotificationCenter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications — QALB" };

export default async function NotificationsPage() {
  const session = await requireAuth();
  const items = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.id))
    .orderBy(desc(notifications.createdAt))
    .limit(100);

  return (
    <NotificationCenter
      userName={session.name}
      timezone={session.timezone}
      initialNotifications={items}
    />
  );
}
