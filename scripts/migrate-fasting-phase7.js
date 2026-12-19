import "dotenv/config";
import fs from "node:fs/promises";
import { Pool } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const sql = await fs.readFile(
      new URL("../migrations/0005_fasting_tracker.sql", import.meta.url),
      "utf8"
    );
    await client.query(sql);
    await client.query("COMMIT");
    console.log("Phase 7 fasting migration verified successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

migrate()
  .catch((error) => {
    console.error(`Phase 7 migration failed and was rolled back: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
