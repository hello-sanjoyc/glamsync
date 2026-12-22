import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/lib/api-client";
import { createPackage, deletePackage, getPackages, updatePackage } from "@/services/packages.service";
import type { CreatePackageInput, Package, UpdatePackageInput } from "@/types/package";

export const usePackages = () => useQuery({ queryKey: ["packages"], queryFn: getPackages });

export function useCreatePackage() {
  const queryClient = useQueryClient();
  return useMutation<Package, ApiRequestError, CreatePackageInput>({
    mutationFn: (input) => createPackage(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useUpdatePackage() {
  const queryClient = useQueryClient();
  return useMutation<Package, ApiRequestError, { id: string; input: UpdatePackageInput }>({
    mutationFn: ({ id, input }) => updatePackage(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useDeletePackage() {
  const queryClient = useQueryClient();
  return useMutation<void, ApiRequestError, string>({
    mutationFn: (id) => deletePackage(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  });
}
