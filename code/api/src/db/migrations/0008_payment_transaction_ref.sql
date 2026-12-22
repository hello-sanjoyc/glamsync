ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "transaction_ref" varchar(255);
