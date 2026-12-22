export interface Appointment {
  id: string;
  businessId: string;
  appointmentNumber: string;
  clientId: string;
  clientName: string;
  primaryServiceName: string | null;
  startAt: string;
  endAt: string;
  businessTimezone: string;
  status: string;
  source: string;
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paymentStatus: string;
  location: string | null;
  customerNotes: string | null;
  internalNotes: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentItemInput {
  serviceId?: string;
  packageId?: string;
  quantity?: number;
  staffId?: string;
}

export interface CreateAppointmentInput {
  clientId: string;
  startAt: string;
  items: AppointmentItemInput[];
  location?: string;
  customerNotes?: string;
  internalNotes?: string;
}

export interface AppointmentItem {
  id: string;
  appointmentId: string;
  serviceId: string | null;
  packageId: string | null;
  nameSnapshot: string;
  durationMinutes: number;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export interface AppointmentDetail {
  appointment: Appointment;
  items: AppointmentItem[];
  staffAssignments: { id: string; staffId: string; staffName?: string }[];
  history: { id: string; oldStatus: string | null; newStatus: string; createdAt: string; reason: string | null }[];
  invoice: { id: string; invoiceNumber: string; status: string } | null;
}

export interface ListAppointmentsParams {
  status?: string;
  staffId?: string;
  serviceId?: string;
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
  keyword?: string;
  page?: number;
  limit?: number;
}
