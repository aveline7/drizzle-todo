CREATE TABLE IF NOT EXISTS "quran_progress" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "surah_number" integer NOT NULL,
  "surah_name" varchar(120) NOT NULL,
  "surah_name_arabic" varchar(120) NOT NULL,
  "starting_ayah" integer NOT NULL,
  "ending_ayah" integer NOT NULL,
  "reading_date" date NOT NULL,
  "notes" text,
  "completed" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "quran_progress_surah_range_check"
    CHECK ("surah_number" BETWEEN 1 AND 114),
  CONSTRAINT "quran_progress_ayah_range_check"
    CHECK ("starting_ayah" >= 1 AND "ending_ayah" >= "starting_ayah")
);

CREATE INDEX IF NOT EXISTS "quran_progress_user_idx"
  ON "quran_progress" ("user_id");
CREATE INDEX IF NOT EXISTS "quran_progress_user_date_idx"
  ON "quran_progress" ("user_id", "reading_date");
