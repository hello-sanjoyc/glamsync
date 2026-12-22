export interface TimeSlot {
  startAt: Date;
  endAt: Date;
}

export interface SlotQuery {
  businessId: string;
  staffId: string;
  date: string; // YYYY-MM-DD, interpreted in the business timezone
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  timezone: string;
  slotGranularityMinutes?: number;
}
