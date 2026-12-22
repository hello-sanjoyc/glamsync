"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { useCreateAppointment } from "@/hooks/useAppointments";
import { useClients, useCreateClient } from "@/hooks/useClients";
import { useServices } from "@/hooks/useServices";
import { useStaff } from "@/hooks/useStaff";
import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import {
  checkLeadTimeAndAdvance,
  isOutsideSlotRange,
  hhmmLabel,
  type BookingGuardWarning,
} from "@/lib/booking-prefs-guard";
import { BookingPrefsWarningModal } from "@/components/dashboard/BookingPrefsWarningModal";

const NEW_CLIENT_SENTINEL = "__new_client__";

const addClientSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phone: z
    .string()
    .refine((v) => v === "" || /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number")
    .optional(),
  email: z.string().email("Enter a valid email address").or(z.literal("")).optional(),
  notes: z.string().optional(),
});
type AddClientFields = z.infer<typeof addClientSchema>;

interface BookingPrefs {
  bookingLeadTimeMinutes: number;
  bookingMaxAdvanceDays: number;
  slotStartTime: string; // "HH:MM"
  slotEndTime: string;
}

function toHourLabel(h: number, mm: string) {
  return h === 0 ? `12:${mm} AM`
    : h < 12 ? `${h}:${mm} AM`
    : h === 12 ? `12:${mm} PM`
    : `${h - 12}:${mm} PM`;
}


function buildTimeOptions(startTime: string, endTime: string) {
  const [startH, startM = 0] = startTime.split(":").map(Number);
  const [endH, endM = 0] = endTime.split(":").map(Number);
  const startMins = startH * 60 + startM;
  const endMins = endH * 60 + endM;
  const options: { value: string; label: string }[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      const totalMins = h * 60 + m;
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      const base = toHourLabel(h, mm);
      const isOutside = totalMins < startMins || totalMins > endMins;
      options.push({ value: `${hh}:${mm}`, label: isOutside ? `${base} ⚠` : base });
    }
  }
  return options;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultDate?: string; // yyyy-mm-dd
}

export function CreateAppointmentModal({ open, onClose, onSuccess, defaultDate }: Props) {
  const clientsQuery = useClients();
  const servicesQuery = useServices();
  const staffQuery = useStaff();
  const createAppointment = useCreateAppointment();
  const createClient = useCreateClient();

  const bookingPrefsQuery = useQuery<BookingPrefs>({
    queryKey: ["settings", "booking"],
    queryFn: () => apiClient.get<BookingPrefs>(endpoints.settings.booking),
    staleTime: 5 * 60 * 1000,
  });

  const slotStart = bookingPrefsQuery.data?.slotStartTime ?? "08:00";
  const slotEnd = bookingPrefsQuery.data?.slotEndTime ?? "20:00";
  const timeOptions = buildTimeOptions(slotStart, slotEnd);

  const [addClientOpen, setAddClientOpen] = useState(false);
  // Set when a chosen time/date triggers a Booking Preferences soft-guard
  // (lead time, max advance, or slot hours). Exactly one of `applyTime`
  // (slot-hours case, fires as the time field changes) or `submitStartAt`
  // (lead-time/max-advance case, fires at submit) is set, telling onConfirm
  // which action to finish.
  const [pendingWarning, setPendingWarning] = useState<{
    warning: BookingGuardWarning;
    applyTime?: string;
    submitStartAt?: string;
  } | null>(null);
  const [selClientId, setSelClientId] = useState("");
  const [selServiceId, setSelServiceId] = useState("");
  const [selStaffId, setSelStaffId] = useState("");
  const [selTime, setSelTime] = useState("");
  const [location, setLocation] = useState("");
  const [formErrors, setFormErrors] = useState<{ client?: string; service?: string; date?: string; time?: string }>({});

  const clientForm = useForm<AddClientFields>({ resolver: zodResolver(addClientSchema) });

  // Pre-fill location from selected client's address
  useEffect(() => {
    if (!selClientId) return;
    const client = (clientsQuery.data ?? []).find((c) => c.id === selClientId);
    if (!client) return;
    const addr = [client.addressLine1, client.city].filter(Boolean).join(", ");
    if (addr) setLocation(addr);
  }, [selClientId, clientsQuery.data]);

  function handleClose() {
    setSelClientId("");
    setSelServiceId("");
    setSelStaffId("");
    setSelTime("");
    setLocation("");
    setFormErrors({});
    onClose();
  }

  function handleClientChange(value: string) {
    if (value === NEW_CLIENT_SENTINEL) {
      setAddClientOpen(true);
    } else {
      setSelClientId(value);
      setFormErrors((e) => ({ ...e, client: undefined }));
    }
  }

  function addClient(values: AddClientFields) {
    createClient.mutate(
      {
        fullName: values.fullName,
        phone: values.phone || undefined,
        email: values.email || undefined,
        notes: values.notes || undefined,
      },
      {
        onSuccess: (newClient) => {
          setSelClientId(newClient.id);
          setAddClientOpen(false);
          clientForm.reset();
        },
      },
    );
  }

  function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date"));

    const errs: typeof formErrors = {};
    if (!selClientId) errs.client = "Select a client";
    if (!selServiceId) errs.service = "Select a service";
    if (!date) errs.date = "Date is required";
    if (!selTime) errs.time = "Select a time";

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const startAtDate = new Date(`${date}T${selTime}:00`);
    const startAt = startAtDate.toISOString();

    // Lead time / max advance are only meaningful at submit time (the date
    // field is uncontrolled and can change after the time was picked). Slot
    // hours is excluded here — it is already screened on the time field
    // itself, and re-checking it would double-prompt for the same violation.
    if (bookingPrefsQuery.data) {
      const warning = checkLeadTimeAndAdvance(startAtDate, bookingPrefsQuery.data);
      if (warning) {
        setPendingWarning({ warning, submitStartAt: startAt });
        return;
      }
    }

    submitAppointment(startAt);
  }

  function submitAppointment(startAt: string) {
    createAppointment.mutate(
      {
        clientId: selClientId,
        startAt,
        location: location.trim() || undefined,
        items: [{ serviceId: selServiceId, staffId: selStaffId || undefined, quantity: 1 }],
      },
      {
        onSuccess: () => {
          handleClose();
          onSuccess?.();
        },
      },
    );
  }

  return (
    <>
      {/* Add Client modal (layer above) */}
      <Modal open={addClientOpen} onClose={() => { setAddClientOpen(false); clientForm.reset(); }} title="Add client" layer={60}>
        <form onSubmit={clientForm.handleSubmit(addClient)} className="space-y-4">
          <label className="block text-sm">
            Full name <span className="text-red-500">*</span>
            <Input {...clientForm.register("fullName")} className="mt-1" placeholder="Riya Mehta" />
            {clientForm.formState.errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{clientForm.formState.errors.fullName.message}</p>
            )}
          </label>
          <label className="block text-sm">
            Phone
            <Input {...clientForm.register("phone")} type="tel" className="mt-1" placeholder="10-digit mobile number" maxLength={10} />
            {clientForm.formState.errors.phone && (
              <p className="mt-1 text-xs text-red-600">{clientForm.formState.errors.phone.message}</p>
            )}
          </label>
          <label className="block text-sm">
            Email
            <Input {...clientForm.register("email")} type="email" className="mt-1" placeholder="riya@example.com" />
            {clientForm.formState.errors.email && (
              <p className="mt-1 text-xs text-red-600">{clientForm.formState.errors.email.message}</p>
            )}
          </label>
          <label className="block text-sm">
            Notes
            <Input {...clientForm.register("notes")} className="mt-1" placeholder="Any notes about this client" />
          </label>
          <Button type="submit" className="w-full" disabled={createClient.isPending}>
            {createClient.isPending ? "Saving…" : "Save client"}
          </Button>
        </form>
      </Modal>

      {/* Create Appointment modal */}
      <Modal open={open} onClose={handleClose} title="Create appointment">
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="block text-sm">
              Client <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              className="mt-1"
              search
              placeholder="Select a client"
              value={selClientId}
              onChange={handleClientChange}
              options={[
                { value: NEW_CLIENT_SENTINEL, label: "+ New client" },
                ...(clientsQuery.data ?? []).map((c) => ({ value: c.id, label: c.fullName })),
              ]}
            />
            {formErrors.client && <p className="mt-1 text-xs text-red-600">{formErrors.client}</p>}
          </div>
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
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Date <span className="text-red-500">*</span>
              <Input
                name="date"
                type="date"
                required
                defaultValue={defaultDate}
                className="mt-1"
                onChange={() => setFormErrors((e) => ({ ...e, date: undefined }))}
              />
              {formErrors.date && <p className="mt-1 text-xs text-red-600">{formErrors.date}</p>}
            </label>
            <div>
              <label className="block text-sm">
                Time <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                className="mt-1"
                placeholder="Select time"
                value={selTime}
                onChange={(v) => {
                  if (isOutsideSlotRange(v, slotStart, slotEnd)) {
                    setPendingWarning({
                      warning: {
                        reason: "slot_hours",
                        message: `${hhmmLabel(v)} is outside your normal working hours (${hhmmLabel(slotStart)} – ${hhmmLabel(slotEnd)}). Continue anyway?`,
                      },
                      applyTime: v,
                    });
                    return;
                  }
                  setSelTime(v);
                  setFormErrors((e) => ({ ...e, time: undefined }));
                }}
                options={timeOptions}
              />
              {formErrors.time && <p className="mt-1 text-xs text-red-600">{formErrors.time}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm">
              Location <span className="font-normal text-plumSoft">(optional)</span>
              <Input
                className="mt-1"
                placeholder="Appointment location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>
          </div>
          <Button type="submit" className="w-full" disabled={createAppointment.isPending}>
            {createAppointment.isPending ? "Saving…" : "Save appointment"}
          </Button>
        </form>
      </Modal>

      {/* Booking Preferences soft-guard confirmation (lead time, max advance,
          or slot hours — whichever the chosen date/time tripped). */}
      {pendingWarning && (
        <BookingPrefsWarningModal
          warning={pendingWarning.warning}
          onCancel={() => setPendingWarning(null)}
          onConfirm={() => {
            if (pendingWarning.applyTime) {
              // Slot-hours case: the time field never committed the value,
              // so apply it now and let the artist review/submit normally.
              setSelTime(pendingWarning.applyTime);
              setFormErrors((e) => ({ ...e, time: undefined }));
              setPendingWarning(null);
              return;
            }
            // Lead-time / max-advance case: the form already validated and
            // had a start time ready — finish that submission now.
            if (pendingWarning.submitStartAt) {
              submitAppointment(pendingWarning.submitStartAt);
            }
            setPendingWarning(null);
          }}
        />
      )}
    </>
  );
}
