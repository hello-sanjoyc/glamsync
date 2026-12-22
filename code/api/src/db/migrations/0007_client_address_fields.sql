ALTER TABLE "clients"
  ADD COLUMN IF NOT EXISTS "address_line1" varchar(255),
  ADD COLUMN IF NOT EXISTS "city" varchar(100),
  ADD COLUMN IF NOT EXISTS "state" varchar(100),
  ADD COLUMN IF NOT EXISTS "postal_code" varchar(20);
