-- GlamSync moves from a 3-tier (Starter/Professional/Elite) pricing model to
-- a single "Professional" plan: INR 499/month, first 2 months free, or
-- INR 4999/year if paid annually. Repurposes the existing 'free' plan row
-- (every business already subscribes to it) into the monthly Professional
-- plan, so no business_subscriptions rows need to move. Adds a second row
-- for the yearly option, for when a billing-cycle choice is wired up.

UPDATE "plans"
  SET "code" = 'professional',
      "name" = 'Professional',
      "price_minor" = 49900,
      "currency" = 'INR',
      "billing_period" = 'monthly'
  WHERE "code" = 'free';

INSERT INTO "plans" ("code", "name", "price_minor", "currency", "billing_period", "is_active")
  SELECT 'professional_yearly', 'Professional', 499900, 'INR', 'yearly', true
  WHERE NOT EXISTS (SELECT 1 FROM "plans" WHERE "code" = 'professional_yearly');

UPDATE "plan_limits"
  SET "bookings_per_cycle" = NULL,
      "max_staff" = NULL,
      "max_clients" = NULL,
      "email_messages_per_cycle" = NULL,
      "whatsapp_messages_per_cycle" = NULL,
      "campaign_sends_per_cycle" = NULL,
      "file_storage_mb" = NULL,
      "analytics_access" = true
  WHERE "plan_id" = (SELECT "id" FROM "plans" WHERE "code" = 'professional');
