"use client";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable, type Column } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { QueryState } from "@/components/dashboard/QueryState";
import { CreateAppointmentModal } from "@/components/dashboard/CreateAppointmentModal";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { useAppointments } from "@/hooks/useAppointments";
import { useDebounce } from "@/hooks/useDebounce";
import Link from "next/link";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import type { Appointment } from "@/types/appointment";

const STATUS_FILTERS = ["All statuses", "pending", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"];

const columns: Column<Appointment>[] = [
  {
    key: "client",
    label: "Client",
    sortValue: (row) => row.clientName,
    render: (row) => (
      <span className="flex items-center gap-2">
        <Avatar name={row.clientName} size="sm" />
        <span>
          <Link
            href={`/clients/${row.clientId}`}
            className="block font-semibold hover:text-rosePrimary hover:underline"
          >
            {row.clientName}
          </Link>
          <Link href={`/appointments/${row.id}`} className="text-xs text-plumSoft hover:text-rosePrimary hover:underline">
            {row.appointmentNumber}
          </Link>
        </span>
      </span>
    ),
  },
  {
    key: "service",
    label: "Service",
    sortValue: (row) => row.primaryServiceName ?? "",
    render: (row) => row.primaryServiceName ?? "—",
  },
  {
    key: "date",
    label: "Date & time",
    sortValue: (row) => row.startAt,
    render: (row) => formatDateTime(row.startAt),
  },
  {
    key: "status",
    label: "Status",
    sortValue: (row) => row.status,
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: "amount",
    label: "Amount",
    sortValue: (row) => row.totalMinor,
    render: (row) => formatCurrency(row.totalMinor / 100, row.currency),
  },
  {
    key: "actions",
    label: "",
    render: (row) => (
      <Link href={`/appointments/${row.id}`} className="font-semibold text-rosePrimary hover:underline">
        View
      </Link>
    ),
  },
];

export default function AppointmentsPage() {
  const [status, setStatus] = useState("All statuses");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const query = useAppointments({
    status: status === "All statuses" ? undefined : status,
    keyword: debouncedSearch || undefined,
  });

  const [open, setOpen] = useState(false);
  const rows = useMemo(() => query.data ?? [], [query.data]);

  return (
    <>
      <PageHeader
        eyebrow="Your schedule"
        title="Appointments"
        description="Manage every booking from one organized place."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Create Appointment
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-55 flex-1 sm:max-w-72">
          <Search size={16} className="absolute left-3 top-3.5 text-plumSoft" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, phone or email"
            className="pl-9"
          />
        </div>
        <SearchableSelect
          value={status}
          onChange={setStatus}
          options={STATUS_FILTERS.map((item) => ({
            value: item,
            label: item.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          }))}
          className="min-w-44"
        />
      </div>
      <QueryState loading={query.isLoading} error={query.isError} retry={() => query.refetch()} />
      {!query.isLoading && !query.isError && (
        <DataTable columns={columns} rows={rows} getKey={(row) => row.id} />
      )}

      <CreateAppointmentModal
        open={open}
        onClose={() => setOpen(false)}
        onSuccess={() => query.refetch()}
      />
    </>
  );
}
