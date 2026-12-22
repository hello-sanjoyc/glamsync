import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { CreateServiceInput, Service, ServiceCategory, UpdateServiceInput } from "@/types/service";

export const getServices = () => apiClient.get<Service[]>(endpoints.services.list);

export const getDeletedServices = () =>
  apiClient.get<Service[]>(endpoints.services.list, { query: { includeDeleted: true, limit: 100 } });

export const restoreService = (id: string) =>
  apiClient.post<Service>(endpoints.services.restore(id));


export const getService = (id: string) => apiClient.get<Service>(endpoints.services.byId(id));

export const createService = (input: CreateServiceInput) =>
  apiClient.post<Service>(endpoints.services.create, input);

export const updateService = (id: string, input: UpdateServiceInput) =>
  apiClient.patch<Service>(endpoints.services.byId(id), input);

export const updateServiceStatus = (id: string, isActive: boolean) =>
  apiClient.patch<Service>(endpoints.services.status(id), { isActive });

export const deleteService = (id: string) => apiClient.delete<void>(endpoints.services.byId(id));

export const getServiceCategories = () =>
  apiClient.get<ServiceCategory[]>(endpoints.services.categories);
