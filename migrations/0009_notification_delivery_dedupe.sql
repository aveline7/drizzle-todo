CREATE TABLE IF NOT EXISTS "notification_deliveries" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "dedupe_key" varchar(220) NOT NULL,
  "delivered_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "notification_deliveries_user_dedupe_unique"
    UNIQUE ("user_id", "dedupe_key")
);

INSERT INTO "notification_deliveries" ("user_id", "dedupe_key", "delivered_at")
SELECT "user_id", "dedupe_key", "created_at"
FROM "notifications"
ON CONFLICT ("user_id", "dedupe_key") DO NOTHING;
