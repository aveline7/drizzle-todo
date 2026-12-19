import { asc, eq, sql } from "drizzle-orm";
import { requireAuth } from "../../lib/auth";
import { db } from "../../lib/db";
import { webinarRegistrations, webinars } from "../../src/db/schema";
import WebinarsPage from "../../src/components/webinars/WebinarsPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Webinars — QALB" };

export default async function WebinarsRoute() {
  const session = await requireAuth();
  const [events, registrations, clockResult] = await Promise.all([
    db.select().from(webinars).orderBy(asc(webinars.startsAt)),
    db
      .select({ webinarId: webinarRegistrations.webinarId })
      .from(webinarRegistrations)
      .where(eq(webinarRegistrations.userId, session.id)),
    db.execute(sql`select now() as now`),
  ]);

  return (
    <WebinarsPage
      userName={session.name}
      webinars={events}
      registrations={registrations.map((registration) => registration.webinarId)}
      currentTime={new Date(clockResult.rows[0].now).getTime()}
    />
  );
}
