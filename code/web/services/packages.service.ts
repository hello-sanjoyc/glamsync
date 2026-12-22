import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { CreatePackageInput, Package, UpdatePackageInput } from "@/types/package";

export const getPackages = () => apiClient.get<Package[]>(endpoints.packages.list);

export const getPackage = (id: string) => apiClient.get<Package>(endpoints.packages.byId(id));

export const createPackage = (input: CreatePackageInput) =>
  apiClient.post<Package>(endpoints.packages.create, input);

export const updatePackage = (id: string, input: UpdatePackageInput) =>
  apiClient.patch<Package>(endpoints.packages.byId(id), input);

export const deletePackage = (id: string) => apiClient.delete<void>(endpoints.packages.byId(id));
