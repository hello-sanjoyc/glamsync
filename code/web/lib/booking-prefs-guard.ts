/**
 * Soft, overridable checks against the business's Booking Preferences
 * (Settings → Booking Preferences). None of these block the action — the
 * backend does not reject anything based on these settings — they only
 * decide whether to show a "this is unusual, continue anyway?" confirmation
 * before the create/reschedule/cancel mutation fires, matching the existing
 * "Outside working hours" pattern in CreateAppointmentModal.
 *
 * Kept deliberately setting-agnostic and framework-free so the same checks
 * can be reused from CreateAppointmentModal, the reschedule modal, and the
 * cancel confirmation in appointments/[id]/page.tsx without duplicating the
 * minute-of-day arithmetic in three places.
 */

export interface BookingGuardPrefs {
  bookingLeadTimeMinutes: number;
  bookingMaxAdvanceDays: number;
  cancellationWindowHours: number;
  slotStartTime: string; // "HH:MM"
  slotEndTime: string; // "HH:MM"
}

/** True when `value` ("HH:MM") falls outside the [startTime, endTime] window. */
export function isOutsideSlotRange(value: string, startTime: string, endTime: string): boolean {
  const [h, m] = value.split(":").map(Number);
  const [startH, startM = 0] = startTime.split(":").map(Number);
  const [endH, endM = 0] = endTime.split(":").map(Number);
  const mins = h * 60 + m;
  return mins < startH * 60 + startM || mins > endH * 60 + endM;
}

/** True when `startAt` is sooner than the configured booking lead time from now. */
export function violatesLeadTime(startAt: Date, leadTimeMinutes: number): boolean {
  if (!leadTimeMinutes) return false;
  return startAt.getTime() - Date.now() < leadTimeMinutes * 60_000;
}

/** True when `startAt` is further out than the configured max advance booking window. */
export function violatesMaxAdvance(startAt: Date, maxAdvanceDays: number): boolean {
  if (!maxAdvanceDays) return false;
  return startAt.getTime() - Date.now() > maxAdvanceDays * 24 * 60 * 60_000;
}

/**
 * True when the appointment's (current, pre-change) start time is sooner than
 * the configured cancellation window from now — used to warn before both
 * cancelling an appointment and rescheduling it away from its current slot.
 */
export function withinCancellationWindow(appointmentStartAt: Date, windowHours: number): boolean {
  if (!windowHours) return false;
  return appointmentStartAt.getTime() - Date.now() < windowHours * 60 * 60_000;
}

/** A single detected violation, carrying the copy to show in the confirm dialog. */
export interface BookingGuardWarning {
  reason: "lead_time" | "max_advance" | "slot_hours" | "cancellation_window";
  message: string;
}

/**
 * Runs the lead-time and max-advance checks against a candidate start time
 * for a NEW or RESCHEDULED appointment. Returns the first violation found, or
 * null if none apply. Does NOT check slot hours — callers that also show a
 * per-keystroke "outside working hours" prompt on a time field (see
 * CreateAppointmentModal) run that check separately so the same violation is
 * never reported twice.
 */
export function checkLeadTimeAndAdvance(
  startAt: Date,
  prefs: Pick<BookingGuardPrefs, "bookingLeadTimeMinutes" | "bookingMaxAdvanceDays">,
): BookingGuardWarning | null {
  if (violatesLeadTime(startAt, prefs.bookingLeadTimeMinutes)) {
    return {
      reason: "lead_time",
      message: `This is less than ${formatMinutes(prefs.bookingLeadTimeMinutes)} from now, below your configured booking lead time. Continue anyway?`,
    };
  }
  if (violatesMaxAdvance(startAt, prefs.bookingMaxAdvanceDays)) {
    return {
      reason: "max_advance",
      message: `This is more than ${prefs.bookingMaxAdvanceDays} day${prefs.bookingMaxAdvanceDays === 1 ? "" : "s"} out, beyond your configured max advance booking window. Continue anyway?`,
    };
  }
  return null;
}

/**
 * Runs the lead-time, max-advance, and slot-hours checks together against a
 * candidate start time. Use this when the caller has NOT already screened
 * slot hours separately (e.g. the reschedule modal, which only validates on
 * submit rather than per-keystroke).
 */
export function checkSchedulingPrefs(
  startAt: Date,
  prefs: BookingGuardPrefs,
): BookingGuardWarning | null {
  const leadOrAdvance = checkLeadTimeAndAdvance(startAt, prefs);
  if (leadOrAdvance) return leadOrAdvance;

  const time = toHHMM(startAt);
  if (isOutsideSlotRange(time, prefs.slotStartTime, prefs.slotEndTime)) {
    return {
      reason: "slot_hours",
      message: `${hhmmLabel(time)} is outside your normal working hours (${hhmmLabel(prefs.slotStartTime)} – ${hhmmLabel(prefs.slotEndTime)}). Continue anyway?`,
    };
  }
  return null;
}

/** Cancellation-window check for cancelling or rescheduling an existing appointment. */
export function checkCancellationWindow(
  appointmentStartAt: Date,
  windowHours: number,
): BookingGuardWarning | null {
  if (!withinCancellationWindow(appointmentStartAt, windowHours)) return null;
  return {
    reason: "cancellation_window",
    message: `This appointment starts within your configured ${windowHours}-hour cancellation window. Continue anyway?`,
  };
}

export function hhmmLabel(value: string): string {
  const [h, m] = value.split(":").map(Number);
  const mm = String(m).padStart(2, "0");
  return h === 0 ? `12:${mm} AM`
    : h < 12 ? `${h}:${mm} AM`
    : h === 12 ? `12:${mm} PM`
    : `${h - 12}:${mm} PM`;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = minutes / 60;
  if (Number.isInteger(hours)) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${minutes} minutes`;
}

function toHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
