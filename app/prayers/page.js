import Dashboard from "../../src/components/dashboard/Dashboard";
import { requireAuth } from "../../lib/auth";
import { getPrayerTimes, getPrayerDate } from "../../lib/prayer-times";
import { db } from "../../lib/db";
import { prayers, tasks } from "../../src/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function PrayersPage({ searchParams }) {
  const session = await requireAuth();
  const params = await searchParams;
  const city = params?.city || session.city || "Bishkek";
  const prayerDate = getPrayerDate(session.timezone || "Asia/Bishkek");

  let prayerResult = null;
  let prayerError = null;
  try {
    prayerResult = await getPrayerTimes(city, prayerDate);
  } catch (error) {
    prayerError = error.message;
  }

  const completionRows = await db
    .select({ prayerName: prayers.prayerName })
    .from(prayers)
    .where(and(eq(prayers.userId, session.id), eq(prayers.prayerDate, prayerDate)));

  const taskRows = await db
    .select({ completed: tasks.completed })
    .from(tasks)
    .where(eq(tasks.userId, session.id));

  return (
    <Dashboard
      userName={session.name}
      city={prayerResult?.city || city}
      prayerDate={prayerDate}
      timings={prayerResult?.timings || {}}
      completedPrayers={completionRows.map((row) => row.prayerName)}
      prayerError={prayerError}
      taskCount={taskRows.length}
      completedTaskCount={taskRows.filter((row) => row.completed).length}
    />
  );
}
