CREATE TABLE IF NOT EXISTS "countries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(100) NOT NULL,
  "iso_code" varchar(2) NOT NULL UNIQUE,
  "dial_code" varchar(8),
  "currency_code" varchar(8),
  "timezone_default" varchar(64)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "states" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(100) NOT NULL,
  "country_id" uuid NOT NULL REFERENCES "countries"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "states_country_id_idx" ON "states" ("country_id");
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_id" varchar(128);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "users_google_id_unique" ON "users" ("google_id") WHERE "google_id" IS NOT NULL;
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "country_id" uuid REFERENCES "countries"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "businesses" DROP COLUMN IF EXISTS "country";
