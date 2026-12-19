CREATE TABLE IF NOT EXISTS "dhikr_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "phrase_key" varchar(160) NOT NULL,
  "arabic_text" text NOT NULL,
  "transliteration" varchar(255),
  "translation" text,
  "target_count" integer DEFAULT 33 NOT NULL,
  "count" integer DEFAULT 0 NOT NULL,
  "log_date" date NOT NULL,
  "completed" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "dhikr_logs_count_check" CHECK ("count" >= 0),
  CONSTRAINT "dhikr_logs_target_check" CHECK ("target_count" > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "dhikr_logs_user_date_phrase_unique"
  ON "dhikr_logs" ("user_id", "log_date", "phrase_key");
CREATE INDEX IF NOT EXISTS "dhikr_logs_user_date_idx"
  ON "dhikr_logs" ("user_id", "log_date");

CREATE TABLE IF NOT EXISTS "dhikr_custom_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "arabic_text" text NOT NULL,
  "transliteration" varchar(255),
  "translation" text,
  "target_count" integer DEFAULT 33 NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "dhikr_custom_target_check" CHECK ("target_count" > 0)
);

CREATE INDEX IF NOT EXISTS "dhikr_custom_user_idx"
  ON "dhikr_custom_entries" ("user_id");
