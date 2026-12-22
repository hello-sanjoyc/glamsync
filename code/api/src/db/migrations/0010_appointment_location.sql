ALTER TABLE "appointments"
  ADD COLUMN IF NOT EXISTS "location" text;

ALTER TABLE "business_settings"
  ADD COLUMN IF NOT EXISTS "booking_settings" jsonb;
