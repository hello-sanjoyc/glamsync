export interface Client {
  id: string;
  businessId: string;
  fullName: string;
  email: string | null;
  normalizedPhone: string | null;
  countryCode: string | null;
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  dateOfBirth: string | null;
  anniversaryDate: string | null;
  gender: string | null;
  preferredContactChannel: string | null;
  marketingConsentStatus: string;
  notes: string | null;
  preferences: Record<string, unknown> | null;
  allergies: string | null;
  tags: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientStatistics {
  totalBookings: number;
  completedBookings: number;
  lifetimeSpendMinor: number;
  lastVisitAt: string | null;
}

export interface CreateClientInput {
  fullName: string;
  email?: string;
  phone?: string;
  notes?: string;
  allergies?: string;
  tags?: string[];
  addressLine1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  dateOfBirth?: string;
  gender?: string;
}

export type UpdateClientInput = Partial<CreateClientInput>;

export interface ClientAppointment {
  id: string;
  appointmentNumber: string;
  startAt: string;
  status: string;
  totalMinor: number;
  currency: string;
  paymentStatus: string;
  primaryServiceName: string | null;
}

export interface ClientPayment {
  id: string;
  amountMinor: number;
  currency: string;
  status: string;
  method: string | null;
  createdAt: string;
}
