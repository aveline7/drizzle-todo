import { desc, eq } from "drizzle-orm";
import { db } from "../../lib/db";
import { tasks } from "../../src/db/schema";
import TaskList from "../../src/components/tasks/TaskList";
import { requireAuth } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const session = await requireAuth();

  const rows = await db
    .select()
    .from(tasks)
    .where(eq(tasks.userId, session.id))
    .orderBy(desc(tasks.createdAt));

  return <TaskList tasks={rows} />;
}
