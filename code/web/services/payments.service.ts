import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { CreateManualPaymentInput, Payment, PaymentsSummary } from "@/types/payment";

export const getPayments = () => apiClient.get<Payment[]>(endpoints.payments.list);

export const getPaymentsByAppointment = (appointmentId: string) =>
  apiClient.get<Payment[]>(endpoints.payments.list, { query: { appointmentId } });

export const getPaymentsSummary = () => apiClient.get<PaymentsSummary>(endpoints.payments.summary);

export const createManualPayment = (input: CreateManualPaymentInput) =>
  apiClient.post<Payment>(endpoints.payments.manual, input);
