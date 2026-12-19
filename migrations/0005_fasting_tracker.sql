DO $$ BEGIN
  CREATE TYPE "fasting_type" AS ENUM ('ramadan', 'voluntary', 'qada');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "fasting_records" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "fasting_date" date NOT NULL,
  "fasting_type" "fasting_type" DEFAULT 'ramadan' NOT NULL,
  "completed" boolean DEFAULT true NOT NULL,
  "notes" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "fasting_records_user_date_unique"
  ON "fasting_records" ("user_id", "fasting_date");
CREATE INDEX IF NOT EXISTS "fasting_records_user_type_idx"
  ON "fasting_records" ("user_id", "fasting_type");
