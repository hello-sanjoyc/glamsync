import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/lib/api-client";
import {
  createClient,
  deleteClient,
  getClient,
  getClientAppointments,
  getClientPayments,
  getClients,
  updateClient,
} from "@/services/clients.service";
import type { Client, CreateClientInput, UpdateClientInput } from "@/types/client";

export const useClients = (search?: string) =>
  useQuery({ queryKey: ["clients", search], queryFn: () => getClients({ search }) });

export const useClient = (id: string) =>
  useQuery({ queryKey: ["clients", id], queryFn: () => getClient(id), enabled: !!id });

export const useClientAppointments = (id: string) =>
  useQuery({ queryKey: ["clients", id, "appointments"], queryFn: () => getClientAppointments(id), enabled: !!id });

export const useClientPayments = (id: string) =>
  useQuery({ queryKey: ["clients", id, "payments"], queryFn: () => getClientPayments(id), enabled: !!id });

export function useCreateClient() {
  const queryClient = useQueryClient();
  return useMutation<Client, ApiRequestError, CreateClientInput>({
    mutationFn: (input) => createClient(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useUpdateClient() {
  const queryClient = useQueryClient();
  return useMutation<Client, ApiRequestError, { id: string; input: UpdateClientInput }>({
    mutationFn: ({ id, input }) => updateClient(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useDeleteClient() {
  const queryClient = useQueryClient();
  return useMutation<void, ApiRequestError, string>({
    mutationFn: (id) => deleteClient(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clients"] }),
  });
}
