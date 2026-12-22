export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPriceMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface Invoice {
  id: string;
  businessId: string;
  appointmentId: string | null;
  clientId: string;
  invoiceNumber: string;
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  status: string;
  issuedAt: string | null;
  dueAt: string | null;
  createdAt: string;
  items?: InvoiceItem[];
}
