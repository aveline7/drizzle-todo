DO $$ BEGIN
  CREATE TYPE "notification_category" AS ENUM (
    'prayer',
    'quran',
    'dhikr',
    'fasting',
    'webinar',
    'announcement',
    'system'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "webinars"
  ADD COLUMN IF NOT EXISTS "cancelled_at" timestamptz;

CREATE TABLE IF NOT EXISTS "notification_preferences" (
  "user_id" uuid PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "prayer_reminders" boolean DEFAULT false NOT NULL,
  "quran_reminders" boolean DEFAULT false NOT NULL,
  "dhikr_reminders" boolean DEFAULT false NOT NULL,
  "fasting_reminders" boolean DEFAULT false NOT NULL,
  "webinar_reminders" boolean DEFAULT false NOT NULL,
  "announcements" boolean DEFAULT false NOT NULL,
  "browser_notifications" boolean DEFAULT false NOT NULL,
  "daily_reminder_time" varchar(5) DEFAULT '20:00' NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "notification_preferences_time_check"
    CHECK ("daily_reminder_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "category" "notification_category" NOT NULL,
  "title" varchar(200) NOT NULL,
  "body" text NOT NULL,
  "link" varchar(255),
  "dedupe_key" varchar(220) NOT NULL,
  "read_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "notifications_user_dedupe_unique"
  ON "notifications" ("user_id", "dedupe_key");
CREATE INDEX IF NOT EXISTS "notifications_user_created_idx"
  ON "notifications" ("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "notifications_user_unread_idx"
  ON "notifications" ("user_id", "read_at");

CREATE TABLE IF NOT EXISTS "system_announcements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(200) NOT NULL,
  "body" text NOT NULL,
  "created_by" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "system_announcements_created_idx"
  ON "system_announcements" ("created_at");
