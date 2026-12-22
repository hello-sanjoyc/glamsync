export interface Payment {
  id: string;
  businessId: string;
  appointmentId: string | null;
  clientId: string;
  clientName: string;
  provider: string;
  providerPaymentId: string | null;
  amountMinor: number;
  currency: string;
  method: string;
  status: string;
  referenceNumber: string | null;
  mrNumber: string | null;
  capturedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentsSummary {
  totalCapturedMinor: number;
}

export interface CreateManualPaymentInput {
  appointmentId?: string;
  clientId: string;
  amountMinor: number;
  currency?: string;
  method: "upi" | "cash" | "card" | "bank_transfer" | "payment_gateway";
  referenceNumber?: string;
}
