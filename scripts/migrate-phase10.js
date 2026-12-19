import "dotenv/config";
import fs from "node:fs/promises";
import { Pool } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const migrationName of [
      "0008_notifications_admin.sql",
      "0009_notification_delivery_dedupe.sql",
    ]) {
      const migration = await fs.readFile(
        new URL(`../migrations/${migrationName}`, import.meta.url),
        "utf8"
      );
      await client.query(migration);
    }
    await client.query("COMMIT");
    console.log("Phase 10 notifications, admin, and delivery deduplication migrations applied.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

migrate()
  .catch((error) => {
    console.error(`Phase 10 migration failed and was rolled back: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
