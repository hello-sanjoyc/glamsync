export interface DashboardStat {
  label: string;
  value: string;
  change: string;
  icon: string;
}

export interface DashboardAppointment {
  id: string;
  appointmentNumber: string;
  clientId: string;
  clientName: string;
  primaryServiceName: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  status: string;
  totalMinor: number;
  currency: string;
}

export interface DashboardTopService {
  serviceId: string;
  name: string;
  bookingCount: number;
}

export interface DashboardSummary {
  stats: DashboardStat[];
  appointments: DashboardAppointment[];
  topServices: DashboardTopService[];
}
