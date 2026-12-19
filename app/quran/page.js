import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { fetchSurahs } from "../../lib/quran";
import { db } from "../../lib/db";
import { quranProgress } from "../../src/db/schema";
import QuranTracker from "../../src/components/quran/QuranTracker";

export const dynamic = "force-dynamic";

export const metadata = { title: "Quran Tracker — QALB" };

export default async function QuranPage() {
  const session = await requireAuth();

  let surahs = [];
  let dataError = null;
  try {
    surahs = await fetchSurahs();
  } catch (error) {
    dataError = error.message;
  }

  const records = await db
    .select()
    .from(quranProgress)
    .where(eq(quranProgress.userId, session.id))
    .orderBy(desc(quranProgress.readingDate), desc(quranProgress.createdAt));

  return (
    <QuranTracker
      userName={session.name}
      surahs={surahs}
      initialRecords={records.map((record) => ({
        id: record.id,
        surahNumber: record.surahNumber,
        surahName: record.surahName,
        surahNameArabic: record.surahNameArabic,
        startingAyah: record.startingAyah,
        endingAyah: record.endingAyah,
        readingDate: record.readingDate,
        notes: record.notes,
        completed: record.completed,
      }))}
      dataError={dataError}
    />
  );
}
