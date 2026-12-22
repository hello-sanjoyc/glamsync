"use client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { BookingGuardWarning } from "@/lib/booking-prefs-guard";

/**
 * Shared confirm dialog for every Booking Preferences soft-guard — lead time,
 * max advance window, slot hours, and the cancellation window. Mirrors the
 * original "Outside working hours" modal's exact shape (ghost Cancel / solid
 * Continue anyway) so the four warnings read as one consistent behavior
 * across create, reschedule, and cancel instead of four different dialogs.
 */
export function BookingPrefsWarningModal({
  warning,
  onCancel,
  onConfirm,
  confirming,
  layer = 70,
}: {
  warning: BookingGuardWarning;
  onCancel: () => void;
  onConfirm: () => void;
  confirming?: boolean;
  layer?: number;
}) {
  return (
    <Modal open onClose={onCancel} title={TITLES[warning.reason]} layer={layer}>
      <div className="space-y-5">
        <p className="text-sm text-plumMuted">{warning.message}</p>
        <div className="flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={onCancel} disabled={confirming}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={onConfirm} disabled={confirming}>
            Continue anyway
          </Button>
        </div>
      </div>
    </Modal>
  );
}

const TITLES: Record<BookingGuardWarning["reason"], string> = {
  lead_time: "Short notice",
  max_advance: "Far in advance",
  slot_hours: "Outside working hours",
  cancellation_window: "Inside cancellation window",
};
