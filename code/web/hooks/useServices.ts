import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/lib/api-client";
import {
  createService,
  deleteService,
  getDeletedServices,
  getServices,
  restoreService,
  updateService,
  updateServiceStatus,
} from "@/services/services.service";
import type { CreateServiceInput, Service, UpdateServiceInput } from "@/types/service";

export const useServices = () => useQuery({ queryKey: ["services"], queryFn: getServices });

export const useDeletedServices = () =>
  useQuery({
    queryKey: ["services", "deleted"],
    queryFn: async () => {
      const all = await getDeletedServices();
      return all.filter((s) => s.deletedAt !== null);
    },
  });

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation<Service, ApiRequestError, CreateServiceInput>({
    mutationFn: (input) => createService(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation<Service, ApiRequestError, { id: string; input: UpdateServiceInput }>({
    mutationFn: ({ id, input }) => updateService(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useUpdateServiceStatus() {
  const queryClient = useQueryClient();
  return useMutation<Service, ApiRequestError, { id: string; isActive: boolean }>({
    mutationFn: ({ id, isActive }) => updateServiceStatus(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation<void, ApiRequestError, string>({
    mutationFn: (id) => deleteService(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useRestoreService() {
  const queryClient = useQueryClient();
  return useMutation<Service, ApiRequestError, string>({
    mutationFn: (id) => restoreService(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}
