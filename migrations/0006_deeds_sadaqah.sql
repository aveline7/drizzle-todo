CREATE TYPE "deed_category" AS ENUM (
  'helping',
  'charity',
  'kindness',
  'family',
  'knowledge',
  'worship',
  'other'
);

CREATE TABLE "deeds" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "category" "deed_category" NOT NULL,
  "description" text NOT NULL,
  "notes" text,
  "deed_date" date NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "deeds_description_length_check" CHECK (char_length("description") BETWEEN 1 AND 500)
);

CREATE INDEX "deeds_user_date_idx" ON "deeds" ("user_id", "deed_date");
CREATE INDEX "deeds_user_category_idx" ON "deeds" ("user_id", "category");

CREATE TABLE "charity_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "amount" numeric(14, 2) NOT NULL,
  "currency" varchar(3) NOT NULL,
  "donation_date" date NOT NULL,
  "description" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "charity_amount_positive_check" CHECK ("amount" > 0),
  CONSTRAINT "charity_currency_format_check" CHECK ("currency" ~ '^[A-Z]{3}$')
);

CREATE INDEX "charity_entries_user_date_idx"
  ON "charity_entries" ("user_id", "donation_date");
CREATE INDEX "charity_entries_user_currency_idx"
  ON "charity_entries" ("user_id", "currency");
