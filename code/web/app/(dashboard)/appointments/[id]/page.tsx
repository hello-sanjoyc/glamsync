"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    CalendarDays,
    Clock,
    MapPin,
    Mail,
    Phone,
    FileText,
    CreditCard,
    XCircle,
    Plus,
} from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { QueryState } from "@/components/dashboard/QueryState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import {
    useAppointmentDetail,
    useCancelAppointment,
    useRescheduleAppointment,
} from "@/hooks/useAppointments";
import { useClient } from "@/hooks/useClients";
import { usePaymentsByAppointment, useAddPayment } from "@/hooks/usePayments";
import { useInvoice } from "@/hooks/useInvoices";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { Input } from "@/components/ui/Input";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { generateInvoicePdf } from "@/lib/invoice-pdf";
import { getInvoice } from "@/services/invoices.service";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
    checkLeadTimeAndAdvance,
    checkCancellationWindow,
    isOutsideSlotRange,
    hhmmLabel,
    type BookingGuardWarning,
} from "@/lib/booking-prefs-guard";
import { BookingPrefsWarningModal } from "@/components/dashboard/BookingPrefsWarningModal";
import { endpoints } from "@/lib/endpoints";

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

function InfoRow({
    icon: Icon,
    label,
    value,
}: {
    icon: React.ElementType;
    label: string;
    value: string | null | undefined;
}) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3">
            <Icon size={15} className="mt-0.5 shrink-0 text-rosePrimary" />
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-plumSoft">
                    {label}
                </p>
                <p className="mt-0.5 text-sm text-charcoal">{value}</p>
            </div>
        </div>
    );
}

function StatTile({
    icon: Icon,
    label,
    value,
}: {
    icon: React.ElementType;
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-[#f1e8eb] bg-[#fdf8fa] px-5 py-4">
            <Icon size={18} className="shrink-0 text-rosePrimary" />
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-plumSoft">
                    {label}
                </p>
                <p className="mt-0.5 text-lg font-semibold text-charcoal">
                    {value}
                </p>
            </div>
        </div>
    );
}

export default function AppointmentDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();
    const detailQuery = useAppointmentDetail(id);
    const cancelAppt = useCancelAppointment();
    const rescheduleAppt = useRescheduleAppointment();

    const [showRescheduleModal, setShowRescheduleModal] = useState(false);
    // Set when a chosen reschedule time/date, or the Cancel action, trips a
    // Booking Preferences soft-guard (lead time, max advance, slot hours, or
    // the cancellation window). Exactly one of `applyTime` (slot-hours,
    // per-keystroke), `confirmReschedule` (lead-time/max-advance, at submit),
    // or `confirmCancel` (cancellation window) is set.
    const [pendingWarning, setPendingWarning] = useState<{
        warning: BookingGuardWarning;
        applyTime?: string;
        confirmReschedule?: boolean;
        confirmCancel?: boolean;
    } | null>(null);
    const [rescheduleDate, setRescheduleDate] = useState("");
    const [rescheduleTime, setRescheduleTime] = useState("");
    const [rescheduleReason, setRescheduleReason] = useState("");

    const appt = detailQuery.data?.appointment;
    const items = detailQuery.data?.items ?? [];
    const history = detailQuery.data?.history ?? [];
    const invoice = detailQuery.data?.invoice ?? null;

    const clientQuery = useClient(appt?.clientId ?? "");
    const paymentsQuery = usePaymentsByAppointment(id);
    const invoiceQuery = useInvoice(invoice?.id);
    const addPayment = useAddPayment(id);
    const paymentSettingsQuery = useQuery<{
        taxEnabled: boolean;
        taxPercentage: number;
        acceptOnlinePayments: boolean;
        sendPaymentReceipts: boolean;
    }>({
        queryKey: ["settings", "payment"],
        queryFn: () => apiClient.get(endpoints.settings.payment),
        staleTime: 5 * 60 * 1000,
    });

    const bookingPrefsQuery = useQuery<{
        bookingLeadTimeMinutes: number;
        bookingMaxAdvanceDays: number;
        cancellationWindowHours: number;
        slotStartTime: string;
        slotEndTime: string;
    }>({
        queryKey: ["settings", "booking"],
        queryFn: () => apiClient.get(endpoints.settings.booking),
        staleTime: 5 * 60 * 1000,
    });
    const slotStart = bookingPrefsQuery.data?.slotStartTime ?? "08:00";
    const slotEnd = bookingPrefsQuery.data?.slotEndTime ?? "20:00";
    const timeOptions = buildTimeOptions(slotStart, slotEnd);

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "card" | "bank_transfer">("cash");
    const [paymentRef, setPaymentRef] = useState("");

    const client = clientQuery.data;
    const payments = paymentsQuery.data ?? [];
    const invoiceDetail = invoiceQuery.data ?? null;
    const paymentSettings = paymentSettingsQuery.data ?? null;

    if (detailQuery.isLoading)
        return (
            <QueryState
                loading
                error={false}
                retry={() => detailQuery.refetch()}
            />
        );
    if (detailQuery.isError || !appt)
        return (
            <QueryState
                loading={false}
                error
                retry={() => detailQuery.refetch()}
            />
        );

    const start = new Date(appt.startAt);
    const end = new Date(appt.endAt);

    const dateLabel = start.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    const timeLabel = `${start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase()} – ${end.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase()}`;

    // When an invoice exists, use its authoritative figures; otherwise derive from payments.
    const amountReceived = invoiceDetail
        ? invoiceDetail.paidMinor
        : payments.filter((p) => p.status === "captured").reduce((s, p) => s + p.amountMinor, 0);
    const balance = invoiceDetail
        ? invoiceDetail.balanceMinor
        : appt.totalMinor - amountReceived;

    const billingSubtotal = invoiceDetail ? invoiceDetail.subtotalMinor : appt.subtotalMinor;
    const billingDiscount = invoiceDetail ? invoiceDetail.discountMinor : appt.discountMinor;
    const billingTax = invoiceDetail ? invoiceDetail.taxMinor : appt.taxMinor;
    const billingTotal = invoiceDetail ? invoiceDetail.totalMinor : appt.totalMinor;
    const billingCurrency = invoiceDetail?.currency ?? appt.currency;

    // Services card: when invoice generated, show its line items; otherwise show appointment items.
    const invoiceItems = invoiceDetail?.items ?? [];
    const services = items.filter((i) => i.serviceId);
    const packages = items.filter((i) => i.packageId);

    const clientAddress =
        [client?.addressLine1, client?.city, client?.state, client?.postalCode]
            .filter(Boolean)
            .join(", ") || null;

    const canCancel = !["cancelled", "completed", "no_show"].includes(appt.status);

    function submitReschedule(startAt: string) {
        rescheduleAppt.mutate(
            { id, startAt, reason: rescheduleReason || undefined },
            {
                onSuccess: () => setShowRescheduleModal(false),
                onError: () => {},
            },
        );
    }

    /**
     * Runs the lead-time/max-advance checks against the NEW time, then (per
     * product decision) the cancellation-window check against the CURRENT
     * appointment time — moving an appointment that starts imminently is
     * treated as disruptive as cancelling it outright. Slot hours is already
     * screened on the time field itself, so it is not re-checked here.
     */
    function attemptReschedule() {
        if (!appt) return;
        const startAtDate = new Date(`${rescheduleDate}T${rescheduleTime}:00`);
        const startAt = startAtDate.toISOString();

        if (bookingPrefsQuery.data) {
            const schedulingWarning = checkLeadTimeAndAdvance(startAtDate, bookingPrefsQuery.data);
            if (schedulingWarning) {
                setPendingWarning({ warning: schedulingWarning, confirmReschedule: true });
                return;
            }
            const cancellationWarning = checkCancellationWindow(
                new Date(appt.startAt),
                bookingPrefsQuery.data.cancellationWindowHours,
            );
            if (cancellationWarning) {
                setPendingWarning({ warning: cancellationWarning, confirmReschedule: true });
                return;
            }
        }

        submitReschedule(startAt);
    }

    function attemptCancel() {
        if (!appt) return;
        if (bookingPrefsQuery.data) {
            const cancellationWarning = checkCancellationWindow(
                new Date(appt.startAt),
                bookingPrefsQuery.data.cancellationWindowHours,
            );
            if (cancellationWarning) {
                setPendingWarning({ warning: cancellationWarning, confirmCancel: true });
                return;
            }
        }
        if (confirm("Cancel this appointment?")) cancelAppt.mutate({ id });
    }

    async function openInvoicePdf(invoiceId: string) {
        try {
            const [invoiceData, bizData, paymentData] = await Promise.all([
                getInvoice(invoiceId),
                apiClient.get<{
                    name: string; email: string | null; phone: string | null;
                    address: string | null; city: string | null; state: string | null; postalCode: string | null;
                }>(endpoints.settings.business),
                apiClient.get<{ paymentTerms?: string; cancellationPolicy?: string }>(endpoints.settings.payment),
            ]);
            generateInvoicePdf(invoiceData, bizData, client ?? null, paymentData);
        } catch {
            toast.error("Could not generate invoice PDF.");
        }
    }

    return (
        <>
        <div className="mx-auto max-w-6xl space-y-6 pb-12">
            {/* Header */}
            <Card className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-[.16em] text-rosePrimary">
                            Appointment Summary
                        </span>
                        <h2 className="font-editorial mt-1 text-3xl font-semibold text-charcoal">
                            Appointment details
                        </h2>
                        <p className="mt-1 text-sm text-plumMuted">
                            Track schedule, client context, and billing in one
                            place.
                        </p>
                    </div>
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft size={15} />
                        Back to appointments
                    </Button>
                </div>

                {/* Stat tiles */}
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <StatTile
                        icon={FileText}
                        label="Status"
                        value={appt.status
                            .replace(/_/g, " ")
                            .replace(/\b\w/g, (c) => c.toUpperCase())}
                    />
                    <StatTile
                        icon={FileText}
                        label="Invoice"
                        value={
                            invoice
                                ? (invoice.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
                                : "Not Created"
                        }
                    />
                    <StatTile
                        icon={CreditCard}
                        label="Balance"
                        value={formatCurrency(
                            Math.max(0, balance) / 100,
                            billingCurrency,
                        )}
                    />
                    <StatTile
                        icon={CreditCard}
                        label="Total"
                        value={formatCurrency(
                            billingTotal / 100,
                            billingCurrency,
                        )}
                    />
                </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Client card */}
                <Card className="p-6">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Client
                    </p>
                    {clientQuery.isLoading ? (
                        <p className="text-sm text-plumSoft">Loading client…</p>
                    ) : client ? (
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Avatar name={client.fullName} size="md" />
                                <div>
                                    <Link
                                        href={`/clients/${client.id}`}
                                        className="font-semibold text-charcoal hover:text-rosePrimary hover:underline"
                                    >
                                        {client.fullName}
                                    </Link>
                                    <div className="mt-0.5">
                                        <StatusBadge status={client.status} />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-3 border-t border-[#f1e8eb] pt-4">
                                <InfoRow
                                    icon={Phone}
                                    label="Phone"
                                    value={client.normalizedPhone}
                                />
                                <InfoRow
                                    icon={Mail}
                                    label="Email"
                                    value={client.email}
                                />
                                <InfoRow
                                    icon={MapPin}
                                    label="Location"
                                    value={clientAddress}
                                />
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-plumSoft">
                            Client not found.
                        </p>
                    )}
                </Card>

                {/* Appointment card */}
                <Card className="p-6">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Appointment
                    </p>
                    <div className="space-y-4">
                        <InfoRow
                            icon={CalendarDays}
                            label="Date"
                            value={dateLabel}
                        />
                        <InfoRow icon={Clock} label="Time" value={timeLabel} />
                        {clientAddress && (
                            <InfoRow
                                icon={MapPin}
                                label="Location"
                                value={clientAddress}
                            />
                        )}
                    </div>

                    {/* Action buttons */}
                    <div className="mt-6 flex flex-wrap gap-2 border-t border-[#f1e8eb] pt-5">
                        {invoice ? (
                            <Button
                                onClick={() => openInvoicePdf(invoice.id)}
                                className="bg-charcoal text-white hover:bg-charcoal/90"
                            >
                                <FileText size={14} />
                                View Invoice
                            </Button>
                        ) : (
                            <Link href={`/appointments/${id}/invoice`}>
                                <Button className="bg-charcoal text-white hover:bg-charcoal/90">
                                    <FileText size={14} />
                                    Create Invoice
                                </Button>
                            </Link>
                        )}
                        {canCancel && (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        const d = new Date(appt.startAt);
                                        setRescheduleDate(d.toISOString().slice(0, 10));
                                        setRescheduleTime(d.toTimeString().slice(0, 5));
                                        setRescheduleReason("");
                                        setShowRescheduleModal(true);
                                    }}
                                >
                                    <CalendarDays size={14} />
                                    Reschedule
                                </Button>
                                <Button
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50"
                                    onClick={() => attemptCancel()}
                                    disabled={cancelAppt.isPending}
                                >
                                    <XCircle size={14} />
                                    Cancel
                                </Button>
                            </>
                        )}
                    </div>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Services & Packages */}
                <Card className="p-6">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Services &amp; Packages
                    </p>
                    {invoiceDetail ? (
                        // Invoice generated — show invoice line items
                        invoiceItems.length > 0 ? (
                            <ul className="space-y-2">
                                {invoiceItems.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <span className="text-charcoal">
                                            {item.description}
                                        </span>
                                        <span className="font-semibold text-charcoal">
                                            {formatCurrency(
                                                item.totalMinor / 100,
                                                billingCurrency,
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-plumSoft">No items on invoice.</p>
                        )
                    ) : (
                        // No invoice yet — show appointment items grouped by type
                        <>
                            {services.length > 0 && (
                                <>
                                    <p className="mb-2 text-sm font-semibold text-charcoal">
                                        Services
                                    </p>
                                    <ul className="mb-4 space-y-2">
                                        {services.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-center justify-between text-sm"
                                            >
                                                <span className="text-charcoal">
                                                    {item.nameSnapshot}
                                                </span>
                                                <span className="font-semibold text-charcoal">
                                                    {formatCurrency(
                                                        item.unitPriceMinor / 100,
                                                        appt.currency,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            {packages.length > 0 && (
                                <>
                                    <p className="mb-2 text-sm font-semibold text-charcoal">
                                        Packages
                                    </p>
                                    <ul className="space-y-2">
                                        {packages.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-center justify-between text-sm"
                                            >
                                                <span className="text-charcoal">
                                                    {item.nameSnapshot}
                                                </span>
                                                <span className="font-semibold text-charcoal">
                                                    {formatCurrency(
                                                        item.unitPriceMinor / 100,
                                                        appt.currency,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            {items.length === 0 && (
                                <p className="text-sm text-plumSoft">
                                    No items recorded.
                                </p>
                            )}
                        </>
                    )}
                </Card>

                {/* Billing */}
                <Card className="p-6">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Billing
                    </p>
                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-charcoal">Subtotal</span>
                            <span className="font-semibold">
                                {formatCurrency(billingSubtotal / 100, billingCurrency)}
                            </span>
                        </div>
                        {billingDiscount > 0 && (
                            <div className="flex justify-between">
                                <span className="text-charcoal">Discount</span>
                                <span className="font-semibold">
                                    -{formatCurrency(billingDiscount / 100, billingCurrency)}
                                </span>
                            </div>
                        )}
                        {paymentSettings?.taxEnabled && billingTax > 0 && (
                            <div className="flex justify-between">
                                <span className="text-charcoal">
                                    Tax{paymentSettings.taxPercentage > 0 ? ` (${paymentSettings.taxPercentage}%)` : ""}
                                </span>
                                <span className="font-semibold">
                                    {formatCurrency(billingTax / 100, billingCurrency)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-[#f1e8eb] pt-3 font-semibold text-charcoal">
                            <span>Total</span>
                            <span>
                                {formatCurrency(billingTotal / 100, billingCurrency)}
                            </span>
                        </div>
                        <div className="flex justify-between pt-1">
                            <span className="text-charcoal">Amount received</span>
                            <span className="font-semibold">
                                {formatCurrency(amountReceived / 100, billingCurrency)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-charcoal">Balance</span>
                            <span
                                className={`font-semibold ${balance > 0 ? "text-red-600" : "text-green-600"}`}
                            >
                                {formatCurrency(Math.max(0, balance) / 100, billingCurrency)}
                            </span>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Payment history */}
            <Card className="p-6">
                <div className="mb-4 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Payment History
                    </p>
                    {invoice && (
                        <Button
                            className="bg-charcoal text-white hover:bg-charcoal/90"
                            onClick={() => {
                                setPaymentAmount("");
                                setPaymentMethod("cash");
                                setPaymentRef("");
                                setShowPaymentModal(true);
                            }}
                        >
                            <Plus size={14} />
                            Add Payment
                        </Button>
                    )}
                </div>
                {payments.length === 0 ? (
                    <p className="py-4 text-center text-sm text-plumSoft">
                        No payments recorded.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead className="border-b border-[#f1e8eb] text-[10px] font-bold uppercase tracking-[.1em] text-plumSoft">
                                <tr>
                                    <th className="pb-3 pr-4">Payment date</th>
                                    <th className="pb-3 pr-4">MR Number</th>
                                    <th className="pb-3 pr-4">Ref #</th>
                                    <th className="pb-3 pr-4">Amount</th>
                                    <th className="pb-3 pr-4">Method</th>
                                    <th className="pb-3 pr-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f1e8eb]">
                                {payments.map((pay) => (
                                    <tr key={pay.id}>
                                        <td className="py-3 pr-4 text-charcoal">
                                            {formatDate(pay.createdAt)}
                                        </td>
                                        <td className="py-3 pr-4 font-mono text-xs text-plumSoft">
                                            {pay.mrNumber ?? "—"}
                                        </td>
                                        <td className="py-3 pr-4 font-mono text-xs text-plumSoft">
                                            {pay.referenceNumber ?? "—"}
                                        </td>
                                        <td className="py-3 pr-4 font-semibold text-charcoal">
                                            {formatCurrency(
                                                pay.amountMinor / 100,
                                                pay.currency,
                                            )}
                                        </td>
                                        <td className="py-3 pr-4 capitalize text-charcoal">
                                            {pay.method.replace(/_/g, " ")}
                                        </td>
                                        <td className="py-3">
                                            <StatusBadge status={pay.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* Add Payment modal */}
            {showPaymentModal && appt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="mb-1 text-lg font-semibold text-charcoal">Add Payment</h3>
                        <p className="mb-5 text-sm text-plumMuted">Record a payment received for this appointment.</p>

                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">
                                    Amount ({appt.currency})
                                    <span className="ml-2 normal-case font-normal text-plumMuted">
                                        Balance: {formatCurrency(Math.max(0, balance) / 100, billingCurrency)}
                                    </span>
                                </label>
                                <Input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    value={paymentAmount}
                                    onChange={(e) => {
                                        const raw = e.target.value.replace(/[^0-9.]/g, "");
                                        const maxAmount = Math.max(0, balance) / 100;
                                        // Clamp: allow empty or valid values up to balance
                                        const num = Number(raw);
                                        if (raw === "") {
                                            setPaymentAmount("");
                                        } else if (!isNaN(num) && num <= maxAmount) {
                                            setPaymentAmount(raw);
                                        }
                                        // Silently ignore anything exceeding balance or non-numeric
                                    }}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">Method</label>
                                <SearchableSelect
                                    value={paymentMethod}
                                    onChange={(v) => setPaymentMethod(v as typeof paymentMethod)}
                                    options={[
                                        { value: "cash", label: "Cash" },
                                        ...(paymentSettings?.acceptOnlinePayments ? [
                                            { value: "upi", label: "UPI" },
                                            { value: "card", label: "Card" },
                                            { value: "bank_transfer", label: "Bank Transfer" },
                                        ] : []),
                                    ]}
                                />
                            </div>
                            <div>
                                {paymentMethod !== "cash" && (
                                    <>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">
                                            Ref # <span className="normal-case font-normal text-plumMuted">(UPI ref, cheque no., transaction ID, etc.)</span>
                                        </label>
                                        <Input
                                            type="text"
                                            placeholder="e.g. UPI123456789"
                                            value={paymentRef}
                                            onChange={(e) => setPaymentRef(e.target.value)}
                                        />
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 flex gap-3">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => setShowPaymentModal(false)}
                                disabled={addPayment.isPending}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1 bg-charcoal text-white hover:bg-charcoal/90"
                                disabled={
                                    addPayment.isPending ||
                                    !paymentAmount ||
                                    Number(paymentAmount) <= 0 ||
                                    Number(paymentAmount) > Math.max(0, balance) / 100
                                }
                                onClick={() => {
                                    addPayment.mutate(
                                        {
                                            appointmentId: id,
                                            clientId: appt.clientId,
                                            amountMinor: Math.round(Number(paymentAmount) * 100),
                                            currency: appt.currency,
                                            method: paymentMethod,
                                            referenceNumber: paymentRef || undefined,
                                        },
                                        {
                                            onSuccess: () => {
                                                setShowPaymentModal(false);
                                            },
                                            onError: () => {},
                                        },
                                    );
                                }}
                            >
                                {addPayment.isPending ? "Saving…" : "Save Payment"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Reschedule modal */}
            {showRescheduleModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="mb-1 text-lg font-semibold text-charcoal">Reschedule Appointment</h3>
                        <p className="mb-5 text-sm text-plumMuted">Pick a new date and time for this appointment.</p>

                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">Date</label>
                                <Input
                                    type="date"
                                    value={rescheduleDate}
                                    onChange={(e) => setRescheduleDate(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">Time</label>
                                <SearchableSelect
                                    placeholder="Select time"
                                    value={rescheduleTime}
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
                                        setRescheduleTime(v);
                                    }}
                                    options={timeOptions}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-plumSoft">Reason (optional)</label>
                                <Input
                                    type="text"
                                    placeholder="e.g. Client requested a later slot"
                                    value={rescheduleReason}
                                    onChange={(e) => setRescheduleReason(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="mt-6 flex gap-3">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => setShowRescheduleModal(false)}
                                disabled={rescheduleAppt.isPending}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1 bg-charcoal text-white hover:bg-charcoal/90"
                                disabled={rescheduleAppt.isPending || !rescheduleDate || !rescheduleTime}
                                onClick={() => attemptReschedule()}
                            >
                                {rescheduleAppt.isPending ? "Saving…" : "Confirm Reschedule"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Status history */}
            {history.length > 0 && (
                <Card className="p-6">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Status History
                    </p>
                    <div className="space-y-3">
                        {history.map((h) => (
                            <div
                                key={h.id}
                                className="flex items-start gap-3 text-sm"
                            >
                                <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rosePrimary" />
                                <div>
                                    <p className="text-charcoal">
                                        {h.oldStatus ? (
                                            <>
                                                <Badge tone="gray">
                                                    {h.oldStatus.replace(
                                                        /_/g,
                                                        " ",
                                                    )}
                                                </Badge>{" "}
                                                →{" "}
                                                <StatusBadge
                                                    status={h.newStatus}
                                                />
                                            </>
                                        ) : (
                                            <StatusBadge status={h.newStatus} />
                                        )}
                                    </p>
                                    {h.reason && (
                                        <p className="mt-0.5 text-xs text-plumSoft">
                                            {h.reason}
                                        </p>
                                    )}
                                    <p className="mt-0.5 text-xs text-plumSoft">
                                        {formatDateTime(h.createdAt)}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>

        {/* Booking Preferences soft-guard confirmation (lead time, max advance,
            slot hours, or the cancellation window — whichever was tripped by
            the reschedule time or the Cancel action). */}
        {pendingWarning && (
            <BookingPrefsWarningModal
                warning={pendingWarning.warning}
                onCancel={() => setPendingWarning(null)}
                onConfirm={() => {
                    if (pendingWarning.applyTime) {
                        // Slot-hours case: the time field never committed the
                        // value, so apply it now and let the artist review/submit.
                        setRescheduleTime(pendingWarning.applyTime);
                        setPendingWarning(null);
                        return;
                    }
                    if (pendingWarning.confirmReschedule) {
                        submitReschedule(new Date(`${rescheduleDate}T${rescheduleTime}:00`).toISOString());
                        setPendingWarning(null);
                        return;
                    }
                    if (pendingWarning.confirmCancel) {
                        cancelAppt.mutate({ id });
                        setPendingWarning(null);
                        return;
                    }
                    setPendingWarning(null);
                }}
            />
        )}
        </>
    );
}
