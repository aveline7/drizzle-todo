import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "@neondatabase/serverless";

const required = [
  "DATABASE_URL",
  "INITIAL_ADMIN_EMAIL",
  "INITIAL_ADMIN_PASSWORD",
  "INITIAL_ADMIN_NAME",
];

const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `DO $$ BEGIN
         CREATE TYPE "user_role" AS ENUM ('user', 'admin');
       EXCEPTION
         WHEN duplicate_object THEN NULL;
       END $$`
    );

    await client.query(
      `CREATE TABLE IF NOT EXISTS "users" (
         "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
         "name" varchar(120) NOT NULL,
         "email" varchar(255) NOT NULL,
         "password_hash" text NOT NULL,
         "role" "user_role" DEFAULT 'user' NOT NULL,
         "city" varchar(100) DEFAULT 'Bishkek' NOT NULL,
         "timezone" varchar(100) DEFAULT 'Asia/Bishkek' NOT NULL,
         "created_at" timestamptz DEFAULT now() NOT NULL,
         "updated_at" timestamptz DEFAULT now() NOT NULL
       );
       CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique" ON "users" ("email");

       CREATE TABLE IF NOT EXISTS "sessions" (
         "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
         "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
         "token_hash" text NOT NULL,
         "expires_at" timestamptz NOT NULL,
         "created_at" timestamptz DEFAULT now() NOT NULL
       );
       CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_unique" ON "sessions" ("token_hash");
       CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id")`
    );

    const passwordHash = await bcrypt.hash(process.env.INITIAL_ADMIN_PASSWORD, 12);
    const email = process.env.INITIAL_ADMIN_EMAIL.trim().toLowerCase();
    const name = process.env.INITIAL_ADMIN_NAME.trim();

    const adminResult = await client.query(
      `INSERT INTO "users" ("name", "email", "password_hash", "role", "city", "timezone")
       VALUES ($1, $2, $3, 'admin', 'Bishkek', 'Asia/Bishkek')
       ON CONFLICT ("email") DO UPDATE
       SET "name" = EXCLUDED."name",
           "role" = 'admin',
           "updated_at" = now()
       RETURNING "id"`,
      [name, email, passwordHash]
    );

    const adminId = adminResult.rows[0].id;

    await client.query(
      `ALTER TABLE "todo"
       ADD COLUMN IF NOT EXISTS "description" text,
       ADD COLUMN IF NOT EXISTS "user_id" uuid REFERENCES "users"("id") ON DELETE CASCADE,
       ADD COLUMN IF NOT EXISTS "category" varchar(50) DEFAULT 'general' NOT NULL,
       ADD COLUMN IF NOT EXISTS "priority" varchar(20) DEFAULT 'medium' NOT NULL,
       ADD COLUMN IF NOT EXISTS "due_date" date,
       ADD COLUMN IF NOT EXISTS "created_at" timestamptz DEFAULT now() NOT NULL,
       ADD COLUMN IF NOT EXISTS "updated_at" timestamptz DEFAULT now() NOT NULL`
    );

    await client.query(
      `UPDATE "todo"
       SET "user_id" = $1
       WHERE "user_id" IS NULL`,
      [adminId]
    );

    await client.query(
      `DO $$
       BEGIN
         IF NOT EXISTS (
           SELECT 1 FROM pg_class c
           JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE c.relname = 'tasks' AND n.nspname = 'public'
         ) THEN
           CREATE TABLE "tasks" (
             "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
             "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
             "legacy_todo_id" integer,
             "title" text NOT NULL,
             "description" text,
             "category" varchar(50) DEFAULT 'general' NOT NULL,
             "priority" varchar(20) DEFAULT 'medium' NOT NULL,
             "due_date" date,
             "completed" boolean DEFAULT false NOT NULL,
             "created_at" timestamptz DEFAULT now() NOT NULL,
             "updated_at" timestamptz DEFAULT now() NOT NULL
           );
           CREATE UNIQUE INDEX "tasks_legacy_todo_unique" ON "tasks" ("legacy_todo_id");
           CREATE INDEX "tasks_user_id_idx" ON "tasks" ("user_id");
         END IF;
       END $$`
    );

    await client.query(
      `INSERT INTO "tasks"
         ("user_id", "legacy_todo_id", "title", "description", "category", "priority",
          "due_date", "completed", "created_at", "updated_at")
       SELECT
         $1,
         "id",
         "text",
         "description",
         "category",
         "priority",
         "due_date",
         "done",
         "created_at",
         "updated_at"
       FROM "todo"
       ON CONFLICT ("legacy_todo_id") DO NOTHING`,
      [adminId]
    );

    await client.query("COMMIT");
    console.log("Migration verified successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

migrate()
  .catch((error) => {
    console.error(`Migration failed and was rolled back: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
