-- There is no client-facing booking page yet, so a new business should not
-- start with these flags showing a feature that does not exist as already
-- enabled. Existing rows are left untouched (an owner who explicitly set one
-- of these keeps their value); only the column default for future inserts
-- changes.
ALTER TABLE "business_settings"
  ALTER COLUMN "allow_online_booking" SET DEFAULT false;

ALTER TABLE "business_settings"
  ALTER COLUMN "allow_online_rescheduling" SET DEFAULT false;

ALTER TABLE "business_settings"
  ALTER COLUMN "allow_online_cancellation" SET DEFAULT false;
