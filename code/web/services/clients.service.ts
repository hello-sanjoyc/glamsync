import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { Client, ClientAppointment, ClientPayment, ClientStatistics, CreateClientInput, UpdateClientInput } from "@/types/client";

interface ListClientsParams {
  page?: number;
  limit?: number;
  search?: string;
  tag?: string;
}

export const getClients = (params: ListClientsParams = {}) =>
  apiClient.get<Client[]>(endpoints.clients.list, { query: params });

export const getClient = (id: string) => apiClient.get<Client>(endpoints.clients.byId(id));

export const getClientStatistics = (id: string) =>
  apiClient.get<ClientStatistics>(endpoints.clients.statistics(id));

export const getClientAppointments = (id: string) =>
  apiClient.get<ClientAppointment[]>(endpoints.clients.appointments(id));

export const getClientPayments = (id: string) =>
  apiClient.get<ClientPayment[]>(endpoints.clients.payments(id));

export const createClient = (input: CreateClientInput) =>
  apiClient.post<Client>(endpoints.clients.create, input);

export const updateClient = (id: string, input: UpdateClientInput) =>
  apiClient.patch<Client>(endpoints.clients.byId(id), input);

export const deleteClient = (id: string) => apiClient.delete<void>(endpoints.clients.byId(id));
