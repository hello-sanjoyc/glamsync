import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { DashboardSummary } from "@/types/dashboard";

export const getDashboard = () => apiClient.get<DashboardSummary>(endpoints.dashboard.summary);
