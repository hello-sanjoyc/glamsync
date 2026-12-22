import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { Invoice, InvoiceItem } from "@/types/invoice";

export interface CreateInvoiceInput {
  appointmentId: string;
  items: { description: string; qty: number; rate: number }[];
  discountMinor: number;
  notes?: string;
}

export const createInvoice = (input: CreateInvoiceInput) =>
  apiClient.post<Invoice>(endpoints.invoices.list, input);

export const getInvoice = (id: string) =>
  apiClient.get<Invoice & { items: InvoiceItem[] }>(endpoints.invoices.byId(id));
