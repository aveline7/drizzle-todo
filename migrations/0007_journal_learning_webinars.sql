CREATE TYPE "learning_category" AS ENUM (
  'quran',
  'hadith',
  'seerah',
  'history',
  'daily_knowledge'
);

CREATE TABLE "journal_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" varchar(200) NOT NULL,
  "content" text NOT NULL,
  "entry_date" date NOT NULL,
  "mood_tag" varchar(50),
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "journal_title_nonempty_check" CHECK (char_length(trim("title")) > 0),
  CONSTRAINT "journal_content_nonempty_check" CHECK (char_length(trim("content")) > 0)
);
CREATE INDEX "journal_entries_user_date_idx"
  ON "journal_entries" ("user_id", "entry_date");

CREATE TABLE "learning_materials" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "category" "learning_category" NOT NULL,
  "title" varchar(200) NOT NULL,
  "description" text NOT NULL,
  "content" text NOT NULL,
  "source_title" varchar(200) NOT NULL,
  "source_url" text NOT NULL,
  "published" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "learning_source_https_check" CHECK ("source_url" ~ '^https://')
);
CREATE INDEX "learning_materials_published_category_idx"
  ON "learning_materials" ("published", "category");

CREATE TABLE "lesson_completions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "material_id" uuid NOT NULL REFERENCES "learning_materials"("id") ON DELETE CASCADE,
  "completed_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX "lesson_completions_user_material_unique"
  ON "lesson_completions" ("user_id", "material_id");
CREATE INDEX "lesson_completions_user_idx" ON "lesson_completions" ("user_id");

CREATE TABLE "webinars" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(200) NOT NULL,
  "description" text NOT NULL,
  "speaker" varchar(160) NOT NULL,
  "starts_at" timestamptz NOT NULL,
  "timezone" varchar(64) DEFAULT 'Asia/Bishkek' NOT NULL,
  "registration_url" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX "webinars_starts_at_idx" ON "webinars" ("starts_at");

CREATE TABLE "webinar_registrations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "webinar_id" uuid NOT NULL REFERENCES "webinars"("id") ON DELETE CASCADE,
  "registered_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX "webinar_registrations_user_webinar_unique"
  ON "webinar_registrations" ("user_id", "webinar_id");
CREATE INDEX "webinar_registrations_user_idx" ON "webinar_registrations" ("user_id");
