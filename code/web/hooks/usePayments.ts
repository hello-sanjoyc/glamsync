import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPayments, getPaymentsByAppointment, getPaymentsSummary, createManualPayment } from "@/services/payments.service";
import type { CreateManualPaymentInput } from "@/types/payment";

export const usePayments = () => useQuery({ queryKey: ["payments"], queryFn: getPayments });

export const usePaymentsSummary = () =>
  useQuery({ queryKey: ["payments", "summary"], queryFn: getPaymentsSummary });

export const usePaymentsByAppointment = (appointmentId: string) =>
  useQuery({
    queryKey: ["payments", "appointment", appointmentId],
    queryFn: () => getPaymentsByAppointment(appointmentId),
    enabled: !!appointmentId,
  });

export const useAddPayment = (appointmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateManualPaymentInput) => createManualPayment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments", "appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["appointments", appointmentId, "detail"] });
    },
  });
};
