import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import { createInvoice, getInvoice, type CreateInvoiceInput } from "@/services/invoices.service";
import type { Invoice } from "@/types/invoice";

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateInvoiceInput) => createInvoice(input),
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({ queryKey: ["appointments", input.appointmentId, "detail"] });
    },
  });
};

export const useInvoice = (id: string | null | undefined) =>
  useQuery({
    queryKey: ["invoices", id],
    queryFn: () => getInvoice(id!),
    enabled: !!id,
  });

export const useInvoicesList = () =>
  useQuery<Invoice[]>({
    queryKey: ["invoices", "list"],
    queryFn: () => apiClient.get<Invoice[]>(endpoints.invoices.list),
  });
