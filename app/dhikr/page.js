import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { dhikrCustomEntries, dhikrLogs } from "../../src/db/schema";
import { bishkekDate } from "../../lib/dates";
import DhikrTracker from "../../src/components/dhikr/DhikrTracker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dhikr Tracker — QALB" };

const PRESETS = [
  {
    key: "subhanallah",
    arabicText: "سُبْحَانَ الله",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah",
    targetCount: 33,
  },
  {
    key: "alhamdulillah",
    arabicText: "الْحَمْدُ لِلَّٰهِ",
    transliteration: "Alhamdulillah",
    translation: "All praise is for Allah",
    targetCount: 33,
  },
  {
    key: "allahu-akbar",
    arabicText: "اللهُ أَكْبَر",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest",
    targetCount: 34,
  },
  {
    key: "la-ilaha-illallah",
    arabicText: "لَا إِلَهَ إِلَّا الله",
    transliteration: "La ilaha illallah",
    translation: "There is no deity worthy of worship except Allah",
    targetCount: 100,
  },
];

export default async function DhikrPage() {
  const session = await requireAuth();
  const today = bishkekDate();

  const customEntries = await db
    .select()
    .from(dhikrCustomEntries)
    .where(eq(dhikrCustomEntries.userId, session.id))
    .orderBy(desc(dhikrCustomEntries.createdAt));

  const todayLogs = await db
    .select()
    .from(dhikrLogs)
    .where(eq(dhikrLogs.userId, session.id))
    .orderBy(desc(dhikrLogs.logDate), desc(dhikrLogs.updatedAt));

  const customPresets = customEntries.map((entry) => ({
    key: `custom-${entry.id}`,
    arabicText: entry.arabicText,
    transliteration: entry.transliteration,
    translation: entry.translation,
    targetCount: entry.targetCount,
    customId: entry.id,
  }));

  const presets = [...PRESETS, ...customPresets];
  const todayMap = new Map(
    todayLogs
      .filter((log) => log.logDate === today)
      .map((log) => [log.phraseKey, log])
  );

  return (
    <DhikrTracker
      userName={session.name}
      presets={presets}
      todayLogs={Object.fromEntries(
        [...todayMap.entries()].map(([key, log]) => [
          key,
          { count: log.count, completed: log.completed, targetCount: log.targetCount },
        ])
      )}
      history={todayLogs.map((log) => ({
        id: log.id,
        phraseKey: log.phraseKey,
        arabicText: log.arabicText,
        count: log.count,
        targetCount: log.targetCount,
        logDate: log.logDate,
        completed: log.completed,
      }))}
      customEntries={customEntries.map((entry) => ({
        id: entry.id,
        arabicText: entry.arabicText,
        transliteration: entry.transliteration,
        translation: entry.translation,
        targetCount: entry.targetCount,
      }))}
    />
  );
}
