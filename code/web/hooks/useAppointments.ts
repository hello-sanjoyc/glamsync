import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/lib/api-client";
import {
  cancelAppointment,
  completeAppointment,
  confirmAppointment,
  createAppointment,
  getAppointmentDetail,
  getAppointments,
  markNoShow,
  rescheduleAppointment,
} from "@/services/appointments.service";
import type { Appointment, AppointmentDetail, CreateAppointmentInput, ListAppointmentsParams } from "@/types/appointment";

export const useAppointments = (params: ListAppointmentsParams = {}) =>
  useQuery({ queryKey: ["appointments", params], queryFn: () => getAppointments(params) });

export const useAppointmentDetail = (id: string) =>
  useQuery<AppointmentDetail, ApiRequestError>({
    queryKey: ["appointments", id, "detail"],
    queryFn: () => getAppointmentDetail(id),
    enabled: !!id,
  });

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation<Appointment, ApiRequestError, CreateAppointmentInput>({
    mutationFn: (input) => createAppointment(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
  });
}

function useAppointmentStatusMutation(mutationFn: (id: string) => Promise<Appointment>) {
  const queryClient = useQueryClient();
  return useMutation<Appointment, ApiRequestError, string>({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export const useConfirmAppointment = () => useAppointmentStatusMutation(confirmAppointment);
export const useCompleteAppointment = () => useAppointmentStatusMutation(completeAppointment);
export const useMarkNoShow = () => useAppointmentStatusMutation(markNoShow);

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation<Appointment, ApiRequestError, { id: string; reason?: string }>({
    mutationFn: ({ id, reason }) => cancelAppointment(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRescheduleAppointment() {
  const queryClient = useQueryClient();
  return useMutation<Appointment, ApiRequestError, { id: string; startAt: string; reason?: string }>({
    mutationFn: ({ id, startAt, reason }) => rescheduleAppointment(id, startAt, reason),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["appointments", id, "detail"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
