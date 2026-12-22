import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import type { Appointment, CreateAppointmentInput, ListAppointmentsParams } from "@/types/appointment";

export const getAppointments = (params: ListAppointmentsParams = {}) =>
  apiClient.get<Appointment[]>(endpoints.appointments.list, { query: params });

export const getAppointment = (id: string) =>
  apiClient.get<{ appointment: Appointment }>(endpoints.appointments.byId(id));

export const getAppointmentDetail = (id: string) =>
  apiClient.get<import("@/types/appointment").AppointmentDetail>(endpoints.appointments.byId(id));

export const createAppointment = (input: CreateAppointmentInput) =>
  apiClient.post<Appointment>(endpoints.appointments.create, input);

export const confirmAppointment = (id: string) =>
  apiClient.post<Appointment>(endpoints.appointments.confirm(id));

export const cancelAppointment = (id: string, reason?: string) =>
  apiClient.post<Appointment>(endpoints.appointments.cancel(id), reason ? { reason } : undefined);

export const completeAppointment = (id: string) =>
  apiClient.post<Appointment>(endpoints.appointments.complete(id));

export const markNoShow = (id: string) => apiClient.post<Appointment>(endpoints.appointments.noShow(id));

export const rescheduleAppointment = (id: string, startAt: string, reason?: string) =>
  apiClient.post<Appointment>(endpoints.appointments.reschedule(id), { startAt, reason });
