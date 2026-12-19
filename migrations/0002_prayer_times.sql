CREATE TABLE IF NOT EXISTS "prayer_times_cache" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "city" varchar(100) NOT NULL,
  "prayer_date" date NOT NULL,
  "timings" jsonb NOT NULL,
  "timezone" varchar(100) DEFAULT 'Asia/Bishkek' NOT NULL,
  "method" integer DEFAULT 3 NOT NULL,
  "fetched_at" timestamptz DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "prayer_times_city_date_unique"
  ON "prayer_times_cache" ("city", "prayer_date");
CREATE INDEX IF NOT EXISTS "prayer_times_lookup_idx"
  ON "prayer_times_cache" ("city", "prayer_date");

CREATE TABLE IF NOT EXISTS "prayers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "prayer_date" date NOT NULL,
  "prayer_name" varchar(20) NOT NULL,
  "completed_at" timestamptz DEFAULT now() NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "prayers_user_date_name_unique"
  ON "prayers" ("user_id", "prayer_date", "prayer_name");
CREATE INDEX IF NOT EXISTS "prayers_user_date_idx"
  ON "prayers" ("user_id", "prayer_date");
