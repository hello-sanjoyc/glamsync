-- Enables GiST exclusion constraints on scalar (uuid) + range types, used
-- below to prevent two active appointment_staff_assignments rows for the
-- same staff member from overlapping in time, enforced at the database
-- level so concurrent booking requests cannot race past the application
-- check (see src/modules/appointments/appointments.service.ts).
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "appointment_staff_assignments"
  ADD CONSTRAINT "appointment_staff_assignments_no_overlap"
  EXCLUDE USING gist (
    staff_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  )
  WHERE (cancelled_at IS NULL);
