-- Fix countries table: drop stub and recreate with correct schema
-- The stub was created by a failed migration attempt that did not roll back DDL.
DROP TABLE IF EXISTS "countries" CASCADE;
--> statement-breakpoint
CREATE TABLE "countries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(100) NOT NULL,
  "iso_code" varchar(2) NOT NULL UNIQUE,
  "dial_code" varchar(8),
  "currency_code" varchar(8),
  "timezone_default" varchar(64)
);
--> statement-breakpoint
-- Recreate states that was CASCADE-dropped
CREATE TABLE IF NOT EXISTS "states" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(100) NOT NULL,
  "country_id" uuid NOT NULL REFERENCES "countries"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "states_country_id_idx" ON "states" ("country_id");
