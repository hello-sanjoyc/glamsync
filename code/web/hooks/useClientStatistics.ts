import { useQuery } from "@tanstack/react-query";
import { getClientStatistics } from "@/services/clients.service";

export const useClientStatistics = (clientId: string) =>
  useQuery({
    queryKey: ["clients", clientId, "statistics"],
    queryFn: () => getClientStatistics(clientId),
  });
