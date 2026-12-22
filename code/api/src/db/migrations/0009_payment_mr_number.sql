ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "mr_number" varchar(100);

-- Move existing auto-generated MR numbers from reference_number into mr_number
-- where the value matches the MR- pattern (auto-generated ones)
UPDATE "payments"
  SET mr_number = reference_number,
      reference_number = transaction_ref
  WHERE reference_number LIKE 'MR-%';

-- Clean up transaction_ref column (now merged back into reference_number)
ALTER TABLE "payments"
  DROP COLUMN IF EXISTS "transaction_ref";
