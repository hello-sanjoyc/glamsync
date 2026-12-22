"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  Mail,
  Phone,
  MapPin,
  Cake,
  User2,
  Clock,
  StickyNote,
  AlertCircle,
  Pencil,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { QueryState } from "@/components/dashboard/QueryState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useClient, useClientAppointments, useClientPayments, useUpdateClient } from "@/hooks/useClients";
import { useClientStatistics } from "@/hooks/useClientStatistics";
import { useCreateAppointment } from "@/hooks/useAppointments";
import { useServices } from "@/hooks/useServices";
import { useStaff } from "@/hooks/useStaff";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";

function InfoRow({ icon: Icon, value }: { icon: React.ElementType; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon size={15} className="mt-0.5 shrink-0 text-rosePrimary" />
      <span className="text-charcoal">{value}</span>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#f1e8eb] bg-[#fdf8fa] p-5 text-center">
      <p className="font-editorial text-3xl font-semibold text-charcoal">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[.12em] text-plumSoft">{label}</p>
    </div>
  );
}

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const clientQuery = useClient(id);
  const statsQuery = useClientStatistics(id);
  const apptQuery = useClientAppointments(id);
  const payQuery = useClientPayments(id);
  const servicesQuery = useServices();
  const staffQuery = useStaff();
  const createAppointment = useCreateAppointment();
  const updateClient = useUpdateClient();

  const [apptOpen, setApptOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editGender, setEditGender] = useState("");
  const [editState, setEditState] = useState("");
  const [selServiceId, setSelServiceId] = useState("");
  const [selStaffId, setSelStaffId] = useState("");
  const [formErrors, setFormErrors] = useState<{ service?: string; date?: string; time?: string }>({});

  const client = clientQuery.data;
  const stats = statsQuery.data;

  if (clientQuery.isLoading) return <QueryState loading={true} error={false} retry={() => clientQuery.refetch()} />;
  if (clientQuery.isError || !client) return <QueryState loading={false} error={true} retry={() => clientQuery.refetch()} />;

  function submitEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (k: string) => (data.get(k) as string | null)?.trim() || undefined;
    updateClient.mutate(
      {
        id,
        input: {
          email: get("email"),
          phone: get("phone"),
          addressLine1: get("addressLine1"),
          city: get("city"),
          state: editState || undefined,
          postalCode: get("postalCode"),
          dateOfBirth: get("dateOfBirth"),
          gender: editGender || undefined,
          notes: get("notes"),
        },
      },
      { onSuccess: () => setEditOpen(false) },
    );
  }

  function openEdit() {
    setEditGender(client?.gender ?? "");
    setEditState(client?.state ?? "");
    setEditOpen(true);
  }

  function resetApptForm() {
    setSelServiceId("");
    setSelStaffId("");
    setFormErrors({});
  }

  function submitAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date"));
    const time = String(data.get("time"));

    const errs: typeof formErrors = {};
    if (!selServiceId) errs.service = "Select a service";
    if (!date) errs.date = "Date is required";
    if (!time) errs.time = "Time is required";
    if (Object.keys(errs).length > 0) { setFormErrors(errs); return; }

    createAppointment.mutate(
      {
        clientId: id,
        startAt: new Date(`${date}T${time}:00`).toISOString(),
        items: [{ serviceId: selServiceId, staffId: selStaffId || undefined, quantity: 1 }],
      },
      {
        onSuccess: () => {
          setApptOpen(false);
          resetApptForm();
          apptQuery.refetch();
          statsQuery.refetch();
        },
      },
    );
  }

  const upcomingCount = (apptQuery.data ?? []).filter((a) =>
    ["pending", "confirmed"].includes(a.status),
  ).length;

  const paymentReceived = (payQuery.data ?? [])
    .filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + p.amountMinor, 0);

  const paymentPending = (payQuery.data ?? [])
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amountMinor, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[.16em] text-rosePrimary">
              Client Profile
            </span>
            <h2 className="font-editorial mt-1 text-3xl font-semibold text-charcoal md:text-4xl">
              {client.fullName}
            </h2>
            <p className="mt-1 text-sm text-plumMuted">
              Detailed activity, billing health, and appointment history.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft size={15} />
              Back to clients
            </Button>
            <Button onClick={() => setApptOpen(true)}>
              <CalendarPlus size={15} />
              New appointment
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        {/* Left column — identity card */}
        <div className="space-y-5">
          <Card className="p-6">
            <div className="relative flex flex-col items-center gap-3 text-center">
              <button
                onClick={openEdit}
                title="Edit details"
                className="absolute right-0 top-0 rounded-lg p-1.5 text-plumSoft hover:bg-[#f5edf0] hover:text-rosePrimary transition-colors"
              >
                <Pencil size={15} />
              </button>
              <Avatar name={client.fullName} size="lg" />
              <div>
                <h3 className="font-editorial text-xl font-semibold text-charcoal">
                  {client.fullName}
                </h3>
                <StatusBadge status={client.status} />
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#f1e8eb] pt-5">
              <InfoRow icon={Mail} value={client.email} />
              <InfoRow icon={Phone} value={client.normalizedPhone} />
              <InfoRow
                icon={Cake}
                value={client.dateOfBirth ? formatDate(client.dateOfBirth) : null}
              />
              <InfoRow
                icon={User2}
                value={
                  client.gender
                    ? client.gender.charAt(0).toUpperCase() + client.gender.slice(1)
                    : null
                }
              />
              {/* Address */}
              {(client.addressLine1 || client.city || client.state || client.postalCode) ? (
                <InfoRow
                  icon={MapPin}
                  value={[client.addressLine1, client.city, client.state, client.postalCode]
                    .filter(Boolean)
                    .join(", ")}
                />
              ) : null}
              {client.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {client.tags.map((tag) => (
                    <Badge key={tag} tone="gray">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {(client.notes || client.allergies) && (
              <div className="mt-5 space-y-3 border-t border-[#f1e8eb] pt-5 text-sm">
                {client.notes && (
                  <div className="flex items-start gap-2">
                    <StickyNote size={14} className="mt-0.5 shrink-0 text-plumSoft" />
                    <p className="text-plumMuted">{client.notes}</p>
                  </div>
                )}
                {client.allergies && (
                  <div className="flex items-start gap-2">
                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#c0693a]" />
                    <p className="text-[#c0693a]">{client.allergies}</p>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Member since */}
          <Card className="flex items-center gap-3 px-5 py-4">
            <Clock size={15} className="shrink-0 text-plumSoft" />
            <div className="text-sm">
              <p className="text-plumSoft">Member since</p>
              <p className="font-semibold text-charcoal">{formatDate(client.createdAt)}</p>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Snapshot tiles */}
          <Card className="p-6">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-plumSoft">
              Snapshot
            </h4>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatTile
                label="Total bookings"
                value={String(stats?.totalBookings ?? "—")}
              />
              <StatTile
                label="Upcoming"
                value={String(upcomingCount)}
              />
              <StatTile
                label="Payment received"
                value={
                  stats
                    ? formatCurrency(paymentReceived / 100)
                    : "—"
                }
              />
              <StatTile
                label="Payment pending"
                value={
                  stats
                    ? formatCurrency(paymentPending / 100)
                    : "—"
                }
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#f1e8eb] px-4 py-3 text-sm">
                <p className="text-plumSoft">Completed visits</p>
                <p className="mt-0.5 font-semibold text-charcoal">
                  {stats?.completedBookings ?? "—"}
                </p>
              </div>
              <div className="rounded-xl border border-[#f1e8eb] px-4 py-3 text-sm">
                <p className="text-plumSoft">Last visit</p>
                <p className="mt-0.5 font-semibold text-charcoal">
                  {stats?.lastVisitAt ? formatDate(stats.lastVisitAt) : "—"}
                </p>
              </div>
            </div>
          </Card>

          {/* Appointments */}
          <Card className="p-6">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-plumSoft">
              Appointments
            </h4>
            <QueryState
              loading={apptQuery.isLoading}
              error={apptQuery.isError}
              retry={() => apptQuery.refetch()}
            />
            {!apptQuery.isLoading && !apptQuery.isError && (
              <>
                {(apptQuery.data ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-plumSoft">No appointments yet.</p>
                ) : (
                  <div className="divide-y divide-[#f1e8eb]">
                    {(apptQuery.data ?? []).map((appt) => (
                      <Link
                        key={appt.id}
                        href={`/appointments/${appt.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-[#fffafb] -mx-1 px-1 rounded-xl transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-plumSoft">
                            {appt.appointmentNumber}
                          </p>
                          <p className="mt-0.5 font-semibold text-charcoal">
                            {formatDateTime(appt.startAt)}
                          </p>
                          <p className="mt-1 text-sm text-rosePrimary">
                            {appt.primaryServiceName ?? "—"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-charcoal">
                            {formatCurrency(appt.totalMinor / 100, appt.currency)}
                          </span>
                          <StatusBadge status={appt.status} />
                          <StatusBadge status={appt.paymentStatus} />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </Card>

          {/* Payments */}
          <Card className="p-6">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-plumSoft">
              Payment history
            </h4>
            <QueryState
              loading={payQuery.isLoading}
              error={payQuery.isError}
              retry={() => payQuery.refetch()}
            />
            {!payQuery.isLoading && !payQuery.isError && (
              <>
                {(payQuery.data ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-plumSoft">No payments recorded.</p>
                ) : (
                  <div className="divide-y divide-[#f1e8eb]">
                    {(payQuery.data ?? []).map((pay) => (
                      <div key={pay.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div>
                          <p className="text-sm font-semibold text-charcoal">
                            {formatCurrency(pay.amountMinor / 100, pay.currency)}
                          </p>
                          <p className="mt-0.5 text-xs text-plumSoft">
                            {pay.method
                              ? pay.method.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                              : "—"}{" "}
                            · {formatDateTime(pay.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={pay.status} />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      </div>

      {/* Edit details modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit client details">
        <form onSubmit={submitEdit} className="space-y-4">
          <label className="block text-sm">
            Email
            <Input
              name="email"
              type="email"
              className="mt-1"
              placeholder="Email address"
              defaultValue={client.email ?? ""}
            />
          </label>
          <label className="block text-sm">
            Phone
            <Input
              name="phone"
              type="tel"
              className="mt-1"
              placeholder="Phone number"
              defaultValue={client.normalizedPhone ?? ""}
            />
          </label>
          <label className="block text-sm">
            Address
            <Input
              name="addressLine1"
              className="mt-1"
              placeholder="Street address"
              defaultValue={client.addressLine1 ?? ""}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              City
              <Input
                name="city"
                className="mt-1"
                placeholder="City"
                defaultValue={client.city ?? ""}
              />
            </label>
            <div>
              <label className="block text-sm">State</label>
              <SearchableSelect
                className="mt-1"
                search
                placeholder="Select state"
                value={editState}
                onChange={setEditState}
                options={[
                  { value: "Andhra Pradesh", label: "Andhra Pradesh" },
                  { value: "Arunachal Pradesh", label: "Arunachal Pradesh" },
                  { value: "Assam", label: "Assam" },
                  { value: "Bihar", label: "Bihar" },
                  { value: "Chhattisgarh", label: "Chhattisgarh" },
                  { value: "Goa", label: "Goa" },
                  { value: "Gujarat", label: "Gujarat" },
                  { value: "Haryana", label: "Haryana" },
                  { value: "Himachal Pradesh", label: "Himachal Pradesh" },
                  { value: "Jharkhand", label: "Jharkhand" },
                  { value: "Karnataka", label: "Karnataka" },
                  { value: "Kerala", label: "Kerala" },
                  { value: "Madhya Pradesh", label: "Madhya Pradesh" },
                  { value: "Maharashtra", label: "Maharashtra" },
                  { value: "Manipur", label: "Manipur" },
                  { value: "Meghalaya", label: "Meghalaya" },
                  { value: "Mizoram", label: "Mizoram" },
                  { value: "Nagaland", label: "Nagaland" },
                  { value: "Odisha", label: "Odisha" },
                  { value: "Punjab", label: "Punjab" },
                  { value: "Rajasthan", label: "Rajasthan" },
                  { value: "Sikkim", label: "Sikkim" },
                  { value: "Tamil Nadu", label: "Tamil Nadu" },
                  { value: "Telangana", label: "Telangana" },
                  { value: "Tripura", label: "Tripura" },
                  { value: "Uttar Pradesh", label: "Uttar Pradesh" },
                  { value: "Uttarakhand", label: "Uttarakhand" },
                  { value: "West Bengal", label: "West Bengal" },
                  { value: "Andaman and Nicobar Islands", label: "Andaman and Nicobar Islands" },
                  { value: "Chandigarh", label: "Chandigarh" },
                  { value: "Dadra and Nagar Haveli and Daman and Diu", label: "Dadra & Nagar Haveli and Daman & Diu" },
                  { value: "Delhi", label: "Delhi" },
                  { value: "Jammu and Kashmir", label: "Jammu and Kashmir" },
                  { value: "Ladakh", label: "Ladakh" },
                  { value: "Lakshadweep", label: "Lakshadweep" },
                  { value: "Puducherry", label: "Puducherry" },
                ]}
              />
            </div>
          </div>
          <label className="block text-sm">
            Postal code
            <Input
              name="postalCode"
              className="mt-1"
              placeholder="PIN / ZIP"
              defaultValue={client.postalCode ?? ""}
            />
          </label>
          <label className="block text-sm">
            Notes
            <textarea
              name="notes"
              rows={3}
              className="mt-1 w-full rounded-xl border border-[#eee4e6] bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-plumSoft focus:outline-none focus:ring-2 focus:ring-rosePrimary/30 resize-none"
              placeholder="Any notes about this client…"
              defaultValue={client.notes ?? ""}
            />
          </label>
          <label className="block text-sm">
            Date of birth
            <Input
              name="dateOfBirth"
              type="date"
              className="mt-1"
              defaultValue={client.dateOfBirth ?? ""}
            />
          </label>
          <div>
            <label className="block text-sm">Gender</label>
            <SearchableSelect
              className="mt-1"
              placeholder="Select gender"
              value={editGender}
              onChange={setEditGender}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
                { value: "other", label: "Other" },
                { value: "undisclosed", label: "Prefer not to say" },
              ]}
            />
          </div>
          <Button type="submit" className="w-full" disabled={updateClient.isPending}>
            {updateClient.isPending ? "Saving…" : "Save details"}
          </Button>
        </form>
      </Modal>

      {/* New appointment modal */}
      <Modal
        open={apptOpen}
        onClose={() => { setApptOpen(false); resetApptForm(); }}
        title="New appointment"
      >
        <form onSubmit={submitAppointment} className="space-y-4">
          {/* Client — read-only */}
          <div>
            <label className="block text-sm">Client</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#eee4e6] bg-[#fdf8fa] px-4 py-2.5 text-sm text-charcoal">
              <Avatar name={client.fullName} size="sm" />
              {client.fullName}
            </div>
          </div>

          {/* Service */}
          <div>
            <label className="block text-sm">
              Service <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              className="mt-1"
              search
              placeholder="Select a service"
              value={selServiceId}
              onChange={(v) => { setSelServiceId(v); setFormErrors((e) => ({ ...e, service: undefined })); }}
              options={(servicesQuery.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
            {formErrors.service && <p className="mt-1 text-xs text-red-600">{formErrors.service}</p>}
          </div>

          {/* Staff */}
          <div>
            <label className="block text-sm">
              Staff member <span className="font-normal text-plumSoft">(optional)</span>
            </label>
            <SearchableSelect
              className="mt-1"
              search
              placeholder="Select staff"
              value={selStaffId}
              onChange={setSelStaffId}
              options={(staffQuery.data ?? []).map((m) => ({ value: m.id, label: m.displayName }))}
            />
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Date <span className="text-red-500">*</span>
              <Input
                name="date"
                type="date"
                className="mt-1"
                onChange={() => setFormErrors((e) => ({ ...e, date: undefined }))}
              />
              {formErrors.date && <p className="mt-1 text-xs text-red-600">{formErrors.date}</p>}
            </label>
            <label className="block text-sm">
              Time <span className="text-red-500">*</span>
              <Input
                name="time"
                type="time"
                className="mt-1"
                onChange={() => setFormErrors((e) => ({ ...e, time: undefined }))}
              />
              {formErrors.time && <p className="mt-1 text-xs text-red-600">{formErrors.time}</p>}
            </label>
          </div>

          <Button type="submit" className="w-full" disabled={createAppointment.isPending}>
            {createAppointment.isPending ? "Booking…" : "Book appointment"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
