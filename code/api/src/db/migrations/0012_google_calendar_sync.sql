-- Tracks the Google Calendar event id for an appointment synced by the
-- google-calendar integration, so reschedule/cancel can find and update or
-- delete the matching event. Null for appointments created before this
-- feature, or when the business has never connected Google Calendar.
ALTER TABLE "appointments"
  ADD COLUMN IF NOT EXISTS "google_calendar_event_id" varchar(255);
