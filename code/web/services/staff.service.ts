import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { CreateStaffInput, Staff } from "@/types/staff";

export const getStaff = () => apiClient.get<Staff[]>(endpoints.staff.list);

export const createStaffMember = (input: CreateStaffInput) =>
  apiClient.post<Staff>(endpoints.staff.create, input);
