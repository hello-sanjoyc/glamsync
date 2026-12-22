import { useQuery } from "@tanstack/react-query";
import { getDashboard } from "@/services/dashboard.service";
export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: getDashboard });
