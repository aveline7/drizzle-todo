import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { fastingRecords } from "../../src/db/schema";
import { getIslamicCalendar } from "../../lib/islamic-calendar";
import { getPrayerTimes } from "../../lib/prayer-times";
import FastingTracker from "../../src/components/fasting/FastingTracker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fasting Tracker — QALB" };

export default async function FastingPage() {
  const session = await requireAuth();

  let calendar = null;
  let calendarError = null;
  try {
    calendar = await getIslamicCalendar();
  } catch (error) {
    calendarError = error.message;
  }

  const city = session.city || "Bishkek";
  let ramadanDays = calendar?.days || [];

  if (ramadanDays.length) {
    const timedDays = await Promise.all(
      ramadanDays.map(async (day) => {
        try {
          const result = await getPrayerTimes(city, day.isoDate);
          return {
            ...day,
            suhoor: result.timings.Fajr,
            iftar: result.timings.Maghrib,
          };
        } catch {
          return day;
        }
      })
    );
    ramadanDays = timedDays;
  }

  const records = await db
    .select()
    .from(fastingRecords)
    .where(eq(fastingRecords.userId, session.id))
    .orderBy(desc(fastingRecords.fastingDate), desc(fastingRecords.createdAt));

  return (
    <FastingTracker
      userName={session.name}
      initialRecords={records.map((record) => ({
        id: record.id,
        fastingDate: String(record.fastingDate),
        fastingType: record.fastingType,
        completed: record.completed,
        notes: record.notes,
      }))}
      hijriDate={calendar?.hijriDate}
      ramadanYear={calendar?.ramadanHijriYear}
      ramadanStart={calendar?.ramadanStart}
      ramadanDays={ramadanDays}
      city={city}
      calendarError={calendarError}
    />
  );
}
