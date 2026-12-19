import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { journalEntries } from "../../src/db/schema";
import JournalTracker from "../../src/components/journal/JournalTracker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Journal — QALB" };

export default async function JournalPage() {
  const session = await requireAuth();
  const entries = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.userId, session.id))
    .orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt));

  return (
    <JournalTracker
      userName={session.name}
      initialEntries={entries.map((entry) => ({
        id: entry.id,
        title: entry.title,
        content: entry.content,
        entryDate: String(entry.entryDate),
        moodTag: entry.moodTag,
      }))}
    />
  );
}
