import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { charityEntries, deeds } from "../../src/db/schema";
import DeedsTracker from "../../src/components/deeds/DeedsTracker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Good Deeds & Sadaqah — QALB" };

export default async function DeedsPage() {
  const session = await requireAuth();
  const [deedRecords, donations] = await Promise.all([
    db
      .select()
      .from(deeds)
      .where(eq(deeds.userId, session.id))
      .orderBy(desc(deeds.deedDate), desc(deeds.createdAt)),
    db
      .select()
      .from(charityEntries)
      .where(eq(charityEntries.userId, session.id))
      .orderBy(desc(charityEntries.donationDate), desc(charityEntries.createdAt)),
  ]);

  return (
    <DeedsTracker
      userName={session.name}
      initialDeeds={deedRecords.map((record) => ({
        id: record.id,
        category: record.category,
        description: record.description,
        notes: record.notes,
        deedDate: String(record.deedDate),
      }))}
      initialDonations={donations.map((record) => ({
        id: record.id,
        amount: record.amount,
        currency: record.currency,
        donationDate: String(record.donationDate),
        description: record.description,
      }))}
    />
  );
}
