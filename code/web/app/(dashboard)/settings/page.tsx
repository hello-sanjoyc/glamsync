"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Bell,
    CalendarDays,
    CheckCircle2,
    CreditCard,
    LockKeyhole,
    Pencil,
    Plug,
    Save,
    ShieldCheck,
    Store,
    Trash2,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { OnboardingForm } from "@/components/dashboard/OnboardingForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Tabs } from "@/components/ui/Tabs";
import { apiClient, getStoredBusinessId } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

// ── Types ────────────────────────────────────────────────────────────────────

interface BookingPrefs {
    bookingLeadTimeMinutes: number;
    bookingMaxAdvanceDays: number;
    cancellationWindowHours: number;
    allowOnlineBooking: boolean;
    allowOnlineRescheduling: boolean;
    allowOnlineCancellation: boolean;
    slotStartTime: string;
    slotEndTime: string;
}

interface NotifPrefs {
    newBookingAlerts: boolean;
    appointmentReminders: boolean;
    paymentUpdates: boolean;
    weeklySummary: boolean;
}

interface PaymentSettings {
    currency: string;
    taxEnabled: boolean;
    taxPercentage: number;
    acceptOnlinePayments: boolean;
    sendPaymentReceipts: boolean;
    paymentTerms: string;
    cancellationPolicy: string;
}

interface StaffMember {
    id: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    status: string;
}

interface GoogleCalendarStatus {
    connected: boolean;
    connectedAccountEmail?: string;
}

interface Subscription {
    planName: string;
    planCode: string;
    status: string;
    priceMinor: number;
    currency: string;
    billingPeriod: string;
    currentPeriodEnd: string | null;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const TABS = [
    "Business Profile",
    "Booking Preferences",
    "Staff Management",
    "Payment Settings",
    "Notifications",
    "Integrations",
    "Subscription",
    "Security",
] as const;

type Tab = (typeof TABS)[number];

function tabIcon(t: Tab) {
    const icons: Record<Tab, React.ReactNode> = {
        "Business Profile": <Store size={20} />,
        "Booking Preferences": <CalendarDays size={20} />,
        "Staff Management": <Users size={20} />,
        "Payment Settings": <CreditCard size={20} />,
        Notifications: <Bell size={20} />,
        Integrations: <Plug size={20} />,
        Subscription: <ShieldCheck size={20} />,
        Security: <LockKeyhole size={20} />,
    };
    return icons[t];
}

const SLOT_HOURS = Array.from({ length: 24 }, (_, h) => {
    const hh = String(h).padStart(2, "0");
    const label = h === 0 ? "12:00 AM" : h < 12 ? `${h}:00 AM` : h === 12 ? "12:00 PM" : `${h - 12}:00 PM`;
    return { value: `${hh}:00`, label };
});

function minutesToLabel(m: number) {
    if (m < 60) return `${m} minutes`;
    return `${m / 60} hour${m / 60 > 1 ? "s" : ""}`;
}

// ── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({
    label,
    description,
    checked,
    onChange,
    unavailable,
}: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (v: boolean) => void;
    /**
     * When set, turning the toggle ON is blocked with an info toast instead of
     * being saved — for a setting with no feature behind it yet. Turning OFF
     * (or an already-off toggle) is always allowed, so a stored `true` from
     * before the feature was pulled can still be switched off.
     */
    unavailable?: string;
}) {
    function handleChange(next: boolean) {
        if (next && unavailable) {
            toast.info(unavailable);
            return;
        }
        onChange(next);
    }

    return (
        <label className="flex cursor-pointer items-center justify-between gap-5 border-b border-[#f2e9ec] py-4">
            <span>
                <strong className="block text-sm">{label}</strong>
                <small className="mt-1 block text-plumSoft">{description}</small>
                {unavailable && !checked && (
                    <small className="mt-1 block font-medium text-rosePrimary">Not available yet</small>
                )}
            </span>
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => handleChange(e.target.checked)}
                className="peer sr-only"
            />
            <span className="relative h-6 w-11 shrink-0 rounded-full bg-[#ddd1d6] transition peer-checked:bg-rosePrimary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rosePrimary after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition after:content-[''] peer-checked:after:translate-x-5" />
        </label>
    );
}

// ── Status feedback ───────────────────────────────────────────────────────────

function SaveBar({
    onSave,
    saving,
    label = "Save changes",
}: {
    onSave: () => void;
    saving: boolean;
    label?: string;
}) {
    return (
        <div className="pt-3">
            <Button type="button" onClick={onSave} disabled={saving}>
                <Save size={16} />
                {saving ? "Saving…" : label}
            </Button>
        </div>
    );
}

function useSave() {
    const [saving, setSaving] = useState(false);

    async function run(fn: () => Promise<void>) {
        setSaving(true);
        try {
            await fn();
        } catch {
            // interceptor already showed the error toast
        } finally {
            setSaving(false);
        }
    }

    return { saving, run };
}

// ── Booking Preferences Tab ───────────────────────────────────────────────────

function BookingPrefsTab() {
    const [prefs, setPrefs] = useState<BookingPrefs | null>(null);
    const [loading, setLoading] = useState(true);
    const save = useSave();

    useEffect(() => {
        apiClient
            .get<BookingPrefs>(endpoints.settings.booking)
            .then(setPrefs)
            .finally(() => setLoading(false));
    }, []);

    if (loading || !prefs)
        return <div className="h-6 w-32 animate-pulse rounded bg-blush" />;

    return (
        <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                    Booking lead time
                    <SearchableSelect
                        className="mt-2"
                        value={String(prefs.bookingLeadTimeMinutes)}
                        onChange={(v) => setPrefs((p) => p && { ...p, bookingLeadTimeMinutes: Number(v) })}
                        options={[30, 60, 120, 240, 480, 1440].map((m) => ({ value: String(m), label: minutesToLabel(m) }))}
                    />
                </label>
                <label className="block text-sm">
                    Max advance booking (days)
                    <SearchableSelect
                        className="mt-2"
                        value={String(prefs.bookingMaxAdvanceDays)}
                        onChange={(v) => setPrefs((p) => p && { ...p, bookingMaxAdvanceDays: Number(v) })}
                        options={[7, 14, 30, 60, 90, 180, 365].map((d) => ({ value: String(d), label: `${d} days` }))}
                    />
                </label>
                <label className="block text-sm">
                    Cancellation window
                    <SearchableSelect
                        className="mt-2"
                        value={String(prefs.cancellationWindowHours)}
                        onChange={(v) => setPrefs((p) => p && { ...p, cancellationWindowHours: Number(v) })}
                        options={[0, 2, 6, 12, 24, 48, 72].map((h) => ({ value: String(h), label: h === 0 ? "No restriction" : `${h} hours` }))}
                    />
                </label>
            </div>
            <div className="border-t border-[#f2e9ec] pt-5">
                <p className="mb-3 text-sm font-medium text-charcoal">Booking slot hours</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                        Start time
                        <SearchableSelect
                            className="mt-2"
                            value={prefs.slotStartTime}
                            onChange={(v) => setPrefs((p) => p && { ...p, slotStartTime: v })}
                            options={SLOT_HOURS.map((h) => ({ value: h.value, label: h.label }))}
                        />
                    </label>
                    <label className="block text-sm">
                        End time
                        <SearchableSelect
                            className="mt-2"
                            value={prefs.slotEndTime}
                            onChange={(v) => setPrefs((p) => p && { ...p, slotEndTime: v })}
                            options={SLOT_HOURS.map((h) => ({ value: h.value, label: h.label }))}
                        />
                    </label>
                </div>
            </div>
            <Toggle
                label="Allow online bookings"
                description="Clients can book directly from your booking page."
                checked={prefs.allowOnlineBooking}
                onChange={(v) => setPrefs((p) => p && { ...p, allowOnlineBooking: v })}
                unavailable="A client-facing booking page isn't available yet. You can still create appointments for clients yourself from Calendar or Appointments."
            />
            <Toggle
                label="Allow online rescheduling"
                description="Clients can reschedule their own appointments."
                checked={prefs.allowOnlineRescheduling}
                onChange={(v) => setPrefs((p) => p && { ...p, allowOnlineRescheduling: v })}
                unavailable="Client self-service rescheduling isn't available yet. You can reschedule appointments for clients from Calendar or Appointments."
            />
            <Toggle
                label="Allow online cancellations"
                description="Clients can cancel their own appointments."
                checked={prefs.allowOnlineCancellation}
                onChange={(v) => setPrefs((p) => p && { ...p, allowOnlineCancellation: v })}
                unavailable="Client self-service cancellation isn't available yet. You can cancel appointments for clients from Calendar or Appointments."
            />
            <SaveBar
                onSave={() => save.run(() => apiClient.patch(endpoints.settings.booking, prefs))}
                saving={save.saving}
            />
        </div>
    );
}

// ── Staff Management Tab ──────────────────────────────────────────────────────

interface EditDraft {
    displayName: string;
    phone: string;
    email: string;
    designation: string;
}

function validatePhone(v: string) {
    if (v === "") return undefined;
    return /^\d{10}$/.test(v) ? undefined : "Enter a valid 10-digit mobile number";
}

function validateEmail(v: string) {
    if (v === "") return undefined;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? undefined : "Enter a valid email address";
}

function StaffRow({
    member,
    onUpdate,
    onRemove,
}: {
    member: StaffMember;
    onUpdate: (updated: StaffMember) => void;
    onRemove: (id: string) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<EditDraft>({
        displayName: member.displayName,
        phone: member.phone ?? "",
        email: member.email ?? "",
        designation: member.designation ?? "",
    });
    const [draftErrors, setDraftErrors] = useState<{ phone?: string; email?: string }>({});
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [togglingStatus, setTogglingStatus] = useState(false);

    async function saveEdit() {
        if (!draft.displayName.trim()) return;
        const phoneErr = validatePhone(draft.phone);
        const emailErr = validateEmail(draft.email);
        if (phoneErr || emailErr) {
            setDraftErrors({ phone: phoneErr, email: emailErr });
            return;
        }
        setDraftErrors({});
        setSaving(true);
        try {
            const updated = await apiClient.patch<StaffMember>(endpoints.staff.byId(member.id), {
                displayName: draft.displayName.trim(),
                phone: draft.phone.trim() || undefined,
                email: draft.email.trim() || undefined,
                designation: draft.designation.trim() || undefined,
            });
            onUpdate(updated);
            setEditing(false);
        } catch {
            // interceptor already showed the error toast
        } finally {
            setSaving(false);
        }
    }

    async function toggleStatus() {
        setTogglingStatus(true);
        try {
            const next = member.status === "active" ? "inactive" : "active";
            const updated = await apiClient.patch<StaffMember>(endpoints.staff.byId(member.id), { status: next });
            onUpdate(updated);
        } catch {
            // interceptor already showed the error toast
        } finally {
            setTogglingStatus(false);
        }
    }

    async function confirmAndRemove() {
        setDeleting(true);
        try {
            await apiClient.delete(endpoints.staff.byId(member.id));
            onRemove(member.id);
        } catch {
            // interceptor already showed the error toast
            setDeleting(false);
            setConfirmDelete(false);
        }
    }

    if (editing) {
        return (
            <div className="rounded-xl border border-rosePrimary/20 bg-[#fdf8f9] p-4 space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block text-xs text-plumMuted">
                        Full name
                        <Input
                            value={draft.displayName}
                            onChange={(e) => setDraft((d) => ({ ...d, displayName: e.target.value }))}
                            className="mt-1"
                            placeholder="Full name"
                        />
                    </label>
                    <label className="block text-xs text-plumMuted">
                        Designation
                        <Input
                            value={draft.designation}
                            onChange={(e) => setDraft((d) => ({ ...d, designation: e.target.value }))}
                            className="mt-1"
                            placeholder="e.g. Makeup Artist"
                        />
                    </label>
                    <label className="block text-xs text-plumMuted">
                        Phone
                        <Input
                            type="tel"
                            value={draft.phone}
                            onChange={(e) => { setDraft((d) => ({ ...d, phone: e.target.value })); setDraftErrors((x) => ({ ...x, phone: undefined })); }}
                            className="mt-1"
                            placeholder="10-digit mobile number"
                            maxLength={10}
                        />
                        {draftErrors.phone && <p className="mt-1 text-xs text-red-600">{draftErrors.phone}</p>}
                    </label>
                    <label className="block text-xs text-plumMuted">
                        Email
                        <Input
                            type="email"
                            value={draft.email}
                            onChange={(e) => { setDraft((d) => ({ ...d, email: e.target.value })); setDraftErrors((x) => ({ ...x, email: undefined })); }}
                            className="mt-1"
                            placeholder="riya@studio.com"
                        />
                        {draftErrors.email && <p className="mt-1 text-xs text-red-600">{draftErrors.email}</p>}
                    </label>
                </div>
                <div className="flex items-center gap-2">
                    <Button type="button" onClick={saveEdit} disabled={saving || !draft.displayName.trim()}>
                        <Save size={14} />
                        {saving ? "Saving…" : "Save"}
                    </Button>
                    <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
                    >
                        <X size={13} /> Cancel
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#f0e7ea] p-4">
            <div className="min-w-0">
                <strong className="block text-sm">{member.displayName}</strong>
                <small className="text-plumSoft">
                    {member.designation ?? "Staff"}
                    {member.phone ? ` · ${member.phone}` : ""}
                    {member.email ? ` · ${member.email}` : ""}
                </small>
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <button
                    type="button"
                    onClick={toggleStatus}
                    disabled={togglingStatus}
                    title={member.status === "active" ? "Set inactive" : "Set active"}
                    className={`text-xs font-medium px-2 py-0.5 rounded-full transition-colors cursor-pointer ${member.status === "active" ? "bg-green-50 text-green-700 hover:bg-green-100" : "bg-[#f2e9ec] text-plumSoft hover:bg-blush"}`}
                >
                    {togglingStatus ? "…" : member.status}
                </button>
                <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="rounded-lg p-1.5 text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
                    aria-label={`Edit ${member.displayName}`}
                >
                    <Pencil size={14} />
                </button>
                {confirmDelete ? (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={confirmAndRemove}
                            disabled={deleting}
                            className="rounded-lg px-2 py-1 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors"
                        >
                            {deleting ? "…" : "Confirm"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="rounded-lg p-1 text-plumSoft hover:bg-blush transition-colors"
                        >
                            <X size={13} />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="rounded-lg p-1.5 text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
                        aria-label={`Remove ${member.displayName}`}
                    >
                        <Trash2 size={14} />
                    </button>
                )}
            </div>
        </div>
    );
}

function StaffTab() {
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteName, setInviteName] = useState("");
    const [invitePhone, setInvitePhone] = useState("");
    const [inviteDesignation, setInviteDesignation] = useState("");
    const [inviting, setInviting] = useState(false);
    const [inviteErrors, setInviteErrors] = useState<{ name?: string; phone?: string; email?: string }>({});

    const load = useCallback(() => {
        apiClient
            .get<StaffMember[]>(endpoints.staff.list)
            .then(setStaff)
            .catch(() => {}) // interceptor already showed the error toast
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { load(); }, [load]);

    async function addStaff() {
        const errs: typeof inviteErrors = {};
        if (!inviteName.trim()) errs.name = "Full name is required";
        const phoneErr = validatePhone(invitePhone);
        const emailErr = validateEmail(inviteEmail);
        if (phoneErr) errs.phone = phoneErr;
        if (emailErr) errs.email = emailErr;
        if (Object.keys(errs).length > 0) { setInviteErrors(errs); return; }
        setInviteErrors({});
        setInviting(true);
        try {
            const created = await apiClient.post<StaffMember>(endpoints.staff.create, {
                displayName: inviteName.trim(),
                email: inviteEmail.trim() || undefined,
                phone: invitePhone.trim() || undefined,
                designation: inviteDesignation.trim() || undefined,
            });
            setStaff((s) => [...s, created]);
            setInviteName("");
            setInviteEmail("");
            setInvitePhone("");
            setInviteDesignation("");
            setInviteErrors({});
        } catch {
            // interceptor already showed the error toast
        } finally {
            setInviting(false);
        }
    }

    if (loading)
        return <div className="h-6 w-32 animate-pulse rounded bg-blush" />;

    return (
        <div className="space-y-5">
            <p className="text-sm text-plumMuted">
                Manage your team members. Each staff member can be assigned services and appointments.
            </p>
            <div className="space-y-3">
                {staff.length === 0 && (
                    <p className="text-sm text-plumSoft italic">No staff added yet.</p>
                )}
                {staff.map((m) => (
                    <StaffRow
                        key={m.id}
                        member={m}
                        onUpdate={(updated) => setStaff((s) => s.map((x) => x.id === updated.id ? updated : x))}
                        onRemove={(id) => setStaff((s) => s.filter((x) => x.id !== id))}
                    />
                ))}
            </div>

            <div className="rounded-2xl border border-[#f0e7ea] p-5 space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                    <UserPlus size={16} className="text-rosePrimary" />
                    Add staff member
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm">
                        Full name <span className="text-red-500">*</span>
                        <Input
                            value={inviteName}
                            onChange={(e) => { setInviteName(e.target.value); setInviteErrors((x) => ({ ...x, name: undefined })); }}
                            placeholder="Riya Mehta"
                            className="mt-2"
                        />
                        {inviteErrors.name && <p className="mt-1 text-xs text-red-600">{inviteErrors.name}</p>}
                    </label>
                    <label className="block text-sm">
                        Designation{" "}
                        <span className="font-normal text-plumSoft">(optional)</span>
                        <Input
                            value={inviteDesignation}
                            onChange={(e) => setInviteDesignation(e.target.value)}
                            placeholder="e.g. Makeup Artist"
                            className="mt-2"
                        />
                    </label>
                    <label className="block text-sm">
                        Phone{" "}
                        <span className="font-normal text-plumSoft">(optional)</span>
                        <Input
                            type="tel"
                            value={invitePhone}
                            onChange={(e) => { setInvitePhone(e.target.value); setInviteErrors((x) => ({ ...x, phone: undefined })); }}
                            placeholder="10-digit mobile number"
                            className="mt-2"
                            maxLength={10}
                        />
                        {inviteErrors.phone && <p className="mt-1 text-xs text-red-600">{inviteErrors.phone}</p>}
                    </label>
                    <label className="block text-sm">
                        Email{" "}
                        <span className="font-normal text-plumSoft">(optional)</span>
                        <Input
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => { setInviteEmail(e.target.value); setInviteErrors((x) => ({ ...x, email: undefined })); }}
                            placeholder="riya@studio.com"
                            className="mt-2"
                        />
                        {inviteErrors.email && <p className="mt-1 text-xs text-red-600">{inviteErrors.email}</p>}
                    </label>
                </div>
                <Button type="button" onClick={addStaff} disabled={inviting || !inviteName.trim()}>
                    <UserPlus size={16} />
                    {inviting ? "Adding…" : "Add staff"}
                </Button>
            </div>
        </div>
    );
}

// ── Payment Settings Tab ──────────────────────────────────────────────────────

const DEFAULT_PAYMENT_TERMS =
    "Advance payment confirms the appointment. The outstanding balance is payable upon " +
    "completion of service. Additional services will be charged separately. Eligible " +
    "refunds will be credited to the original payment method.";

const DEFAULT_CANCELLATION_POLICY =
    "24 hours or more: Free cancellation\n" +
    "12–24 hours: 25% cancellation charge\n" +
    "2–12 hours: 50% cancellation charge\n" +
    "Less than 2 hours / No-show: Prepayment forfeited\n" +
    "Service provider cancellation: Full refund\n\n" +
    "Cancellation charges are calculated on the booking value, capped at the amount paid. " +
    "Eligible refunds normally take 5–7 working days after initiation. Applicable statutory " +
    "rights remain unaffected.";

function PaymentTab() {
    const [settings, setSettings] = useState<PaymentSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const save = useSave();

    useEffect(() => {
        apiClient
            .get<PaymentSettings>(endpoints.settings.payment)
            .then((data) =>
                setSettings({
                    ...data,
                    paymentTerms: data.paymentTerms || DEFAULT_PAYMENT_TERMS,
                    cancellationPolicy: data.cancellationPolicy || DEFAULT_CANCELLATION_POLICY,
                })
            )
            .finally(() => setLoading(false));
    }, []);

    if (loading || !settings)
        return <div className="h-6 w-32 animate-pulse rounded bg-blush" />;

    return (
        <div className="space-y-5">
            <label className="block text-sm">
                Business currency
                <SearchableSelect
                    className="mt-2 max-w-xs"
                    value={settings.currency}
                    onChange={(v) => setSettings((s) => s && { ...s, currency: v })}
                    options={[
                        { value: "INR", label: "INR — Indian Rupee" },
                        { value: "USD", label: "USD — US Dollar" },
                        { value: "GBP", label: "GBP — British Pound" },
                        { value: "EUR", label: "EUR — Euro" },
                        { value: "AED", label: "AED — UAE Dirham" },
                        { value: "SGD", label: "SGD — Singapore Dollar" },
                        { value: "AUD", label: "AUD — Australian Dollar" },
                    ]}
                />
            </label>
            <Toggle
                label="Enable tax on invoices"
                description="Add GST / VAT to client invoices."
                checked={settings.taxEnabled}
                onChange={(v) => setSettings((s) => s && { ...s, taxEnabled: v })}
            />
            {settings.taxEnabled && (
                <label className="block text-sm">
                    Tax percentage (%)
                    <Input
                        type="number"
                        min={0}
                        max={100}
                        className="mt-2 max-w-[120px]"
                        value={settings.taxPercentage}
                        onChange={(e) =>
                            setSettings((s) => s && { ...s, taxPercentage: Number(e.target.value) })
                        }
                    />
                </label>
            )}
            <Toggle
                label="Accept online payments"
                description="Let clients pay securely when booking. (Payment gateway integration required.)"
                checked={settings.acceptOnlinePayments}
                onChange={(v) => setSettings((s) => s && { ...s, acceptOnlinePayments: v })}
            />
            <Toggle
                label="Send payment receipts"
                description="Automatically email a receipt after payment."
                checked={settings.sendPaymentReceipts}
                onChange={(v) => setSettings((s) => s && { ...s, sendPaymentReceipts: v })}
            />

            {/* Invoice text sections */}
            <div className="border-t border-[#f2e9ec] pt-5 space-y-5">
                <div>
                    <p className="text-sm font-semibold text-charcoal">Payment Terms &amp; Conditions</p>
                    <p className="mt-0.5 text-xs text-plumSoft">
                        Printed on every invoice under the payment terms section.
                    </p>
                    <textarea
                        rows={5}
                        value={settings.paymentTerms}
                        onChange={(e) => setSettings((s) => s && { ...s, paymentTerms: e.target.value })}
                        maxLength={2000}
                        placeholder="Enter your payment terms and conditions…"
                        className="mt-2 w-full resize-y rounded-xl border border-[#e8dce0] bg-white px-4 py-3 font-sans text-sm leading-relaxed text-charcoal outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-2 focus:ring-rosePrimary/10"
                    />
                    <p className="mt-1 text-right text-xs text-plumSoft">
                        {settings.paymentTerms.length}/2000
                    </p>
                </div>

                <div>
                    <p className="text-sm font-semibold text-charcoal">Cancellation &amp; Refund Policy</p>
                    <p className="mt-0.5 text-xs text-plumSoft">
                        Printed on every invoice under the cancellation policy section.
                    </p>
                    <textarea
                        rows={8}
                        value={settings.cancellationPolicy}
                        onChange={(e) => setSettings((s) => s && { ...s, cancellationPolicy: e.target.value })}
                        maxLength={2000}
                        placeholder="Enter your cancellation and refund policy…"
                        className="mt-2 w-full resize-y rounded-xl border border-[#e8dce0] bg-white px-4 py-3 font-sans text-sm leading-relaxed text-charcoal outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-2 focus:ring-rosePrimary/10"
                    />
                    <p className="mt-1 text-right text-xs text-plumSoft">
                        {settings.cancellationPolicy.length}/2000
                    </p>
                </div>
            </div>

            <SaveBar
                onSave={() => save.run(() => apiClient.patch(endpoints.settings.payment, settings))}
                saving={save.saving}
            />
        </div>
    );
}

// ── Notifications Tab ─────────────────────────────────────────────────────────

function NotificationsTab() {
    const [prefs, setPrefs] = useState<NotifPrefs | null>(null);
    const [loading, setLoading] = useState(true);
    const save = useSave();

    useEffect(() => {
        apiClient
            .get<NotifPrefs>(endpoints.settings.notifications)
            .then(setPrefs)
            .finally(() => setLoading(false));
    }, []);

    if (loading || !prefs)
        return <div className="h-6 w-32 animate-pulse rounded bg-blush" />;

    return (
        <div className="space-y-1">
            <Toggle
                label="New booking alerts"
                description="Get notified when a client requests an appointment."
                checked={prefs.newBookingAlerts}
                onChange={(v) => setPrefs((p) => p && { ...p, newBookingAlerts: v })}
            />
            <Toggle
                label="Appointment reminders"
                description="Send clients a reminder before their visit."
                checked={prefs.appointmentReminders}
                onChange={(v) => setPrefs((p) => p && { ...p, appointmentReminders: v })}
            />
            <Toggle
                label="Payment updates"
                description="Get notified when a payment is received or fails."
                checked={prefs.paymentUpdates}
                onChange={(v) => setPrefs((p) => p && { ...p, paymentUpdates: v })}
            />
            <Toggle
                label="Weekly summary"
                description="Receive a weekly snapshot of your studio activity."
                checked={prefs.weeklySummary}
                onChange={(v) => setPrefs((p) => p && { ...p, weeklySummary: v })}
            />
            <SaveBar
                onSave={() => save.run(() => apiClient.patch(endpoints.settings.notifications, prefs))}
                saving={save.saving}
            />
        </div>
    );
}

// ── Integrations Tab ──────────────────────────────────────────────────────────

const COMING_SOON_INTEGRATIONS = [
    ["WhatsApp Business", "Send booking confirmations and reminders"],
    ["Razorpay", "Collect online payments from clients"],
    ["Instagram", "Showcase your portfolio and accept bookings"],
];

function IntegrationsTab() {
    const [status, setStatus] = useState<GoogleCalendarStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const loadStatus = useCallback(() => {
        return apiClient
            .get<GoogleCalendarStatus>(endpoints.integrations.googleCalendar.status)
            .then(setStatus)
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        loadStatus();
    }, [loadStatus]);

    async function handleConnect() {
        setBusy(true);
        try {
            const { authUrl } = await apiClient.post<{ authUrl: string }>(
                endpoints.integrations.googleCalendar.connect,
                {},
            );
            window.location.href = authUrl;
        } catch {
            setBusy(false);
        }
    }

    async function handleDisconnect() {
        setBusy(true);
        try {
            await apiClient.delete(endpoints.integrations.googleCalendar.disconnect);
            toast.success("Google Calendar disconnected.");
            loadStatus();
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-4">
            <p className="text-sm leading-6 text-plumMuted">
                Connect your favourite tools to GlamSync.
            </p>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#f0e7ea] p-4">
                <span>
                    <strong className="block text-sm">Google Calendar</strong>
                    <small className="text-plumSoft">
                        Keep your appointments synced automatically
                    </small>
                    {status?.connected && status.connectedAccountEmail && (
                        <small className="mt-1 flex items-center gap-1 font-medium text-emerald-600">
                            <CheckCircle2 size={14} /> Connected as {status.connectedAccountEmail}
                        </small>
                    )}
                </span>
                {loading ? (
                    <div className="h-8 w-24 animate-pulse rounded-full bg-blush" />
                ) : status?.connected ? (
                    <Button type="button" variant="outline" onClick={handleDisconnect} disabled={busy}>
                        {busy ? "Disconnecting…" : "Disconnect"}
                    </Button>
                ) : (
                    <Button type="button" onClick={handleConnect} disabled={busy}>
                        {busy ? "Redirecting…" : "Connect"}
                    </Button>
                )}
            </div>

            {COMING_SOON_INTEGRATIONS.map(([name, desc]) => (
                <div
                    key={name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#f0e7ea] p-4"
                >
                    <span>
                        <strong className="block text-sm">{name}</strong>
                        <small className="text-plumSoft">{desc}</small>
                    </span>
                    <span className="rounded-full bg-blush px-3 py-1 text-xs font-semibold text-plumSoft">
                        Coming soon
                    </span>
                </div>
            ))}
        </div>
    );
}

// ── Subscription Tab ──────────────────────────────────────────────────────────

function SubscriptionTab() {
    const [sub, setSub] = useState<Subscription | null | undefined>(undefined);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiClient
            .get<Subscription | null>(endpoints.settings.subscription)
            .then(setSub)
            .finally(() => setLoading(false));
    }, []);

    if (loading)
        return <div className="h-24 animate-pulse rounded-2xl bg-blush" />;

    if (!sub) {
        return (
            <div className="rounded-2xl bg-blush p-5">
                <span className="text-xs font-bold uppercase tracking-[.15em] text-rosePrimary">
                    No active plan
                </span>
                <p className="mt-2 text-sm text-plumMuted">
                    You are on the free tier. Plan upgrades will be available soon.
                </p>
            </div>
        );
    }

    const price = (sub.priceMinor / 100).toLocaleString("en-IN", {
        style: "currency",
        currency: sub.currency,
        maximumFractionDigits: 0,
    });

    return (
        <div className="space-y-5">
            <div className="rounded-2xl bg-blush p-5">
                <span className="text-xs font-bold uppercase tracking-[.15em] text-rosePrimary">
                    Current plan
                </span>
                <strong className="font-editorial mt-2 block text-2xl">{sub.planName}</strong>
                <p className="mt-1 text-sm text-plumMuted">
                    {price}/{sub.billingPeriod} ·{" "}
                    <span
                        className={
                            sub.status === "active" || sub.status === "trialing"
                                ? "text-[#43895b] font-semibold"
                                : "text-red-600 font-semibold"
                        }
                    >
                        {sub.status}
                    </span>
                </p>
                {sub.currentPeriodEnd && (
                    <p className="mt-1 text-xs text-plumSoft">
                        Renews{" "}
                        {formatDate(sub.currentPeriodEnd)}
                    </p>
                )}
            </div>
            <p className="text-sm text-plumMuted">
                Plan changes and billing management will be available when payments are connected.
            </p>
        </div>
    );
}

// ── Security Tab ──────────────────────────────────────────────────────────────

function SecurityTab() {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const save = useSave();

    const [pwErrors, setPwErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});

    async function changePassword() {
        const errs: typeof pwErrors = {};
        if (!current) errs.current = "Current password is required";
        if (next.length < 8) errs.next = "New password must be at least 8 characters";
        if (next !== confirm) errs.confirm = "Passwords do not match";
        if (Object.keys(errs).length > 0) { setPwErrors(errs); return; }
        setPwErrors({});
        await save.run(async () => {
            await apiClient.post(endpoints.settings.changePassword, {
                currentPassword: current,
                newPassword: next,
            });
            setCurrent("");
            setNext("");
            setConfirm("");
            setPwErrors({});
        });
    }

    const mismatch = confirm.length > 0 && next !== confirm;

    return (
        <div className="space-y-5">
            <div className="space-y-4">
                <label className="block text-sm">
                    Current password <span className="text-red-500">*</span>
                    <Input
                        type="password"
                        className="mt-2"
                        placeholder="Current password"
                        value={current}
                        onChange={(e) => { setCurrent(e.target.value); setPwErrors((x) => ({ ...x, current: undefined })); }}
                        autoComplete="current-password"
                    />
                    {pwErrors.current && <span className="mt-1 block text-xs text-red-600">{pwErrors.current}</span>}
                </label>
                <label className="block text-sm">
                    New password <span className="text-red-500">*</span>
                    <Input
                        type="password"
                        className="mt-2"
                        placeholder="New password (min 8 characters)"
                        value={next}
                        onChange={(e) => { setNext(e.target.value); setPwErrors((x) => ({ ...x, next: undefined })); }}
                        autoComplete="new-password"
                    />
                    {pwErrors.next && <span className="mt-1 block text-xs text-red-600">{pwErrors.next}</span>}
                </label>
                <label className="block text-sm">
                    Confirm new password <span className="text-red-500">*</span>
                    <Input
                        type="password"
                        className={`mt-2 ${mismatch || pwErrors.confirm ? "border-red-400" : ""}`}
                        placeholder="Confirm new password"
                        value={confirm}
                        onChange={(e) => { setConfirm(e.target.value); setPwErrors((x) => ({ ...x, confirm: undefined })); }}
                        autoComplete="new-password"
                    />
                    {(mismatch || pwErrors.confirm) && (
                        <span className="mt-1 block text-xs text-red-600">
                            {pwErrors.confirm ?? "Passwords do not match."}
                        </span>
                    )}
                </label>
            </div>
            <SaveBar
                onSave={changePassword}
                saving={save.saving}
                label="Change password"
            />
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

function SettingsPageInner() {
    const router = useRouter();
    const params = useSearchParams();
    const [active, setActive] = useState<Tab>(() => {
        const tab = params.get("tab");
        return tab && (TABS as readonly string[]).includes(tab) ? (tab as Tab) : TABS[0];
    });

    useEffect(() => {
        const connected = params.get("googleCalendarConnected");
        const error = params.get("googleCalendarError");
        if (connected) {
            toast.success("Google Calendar connected.");
            router.replace("/settings?tab=Integrations");
        } else if (error) {
            toast.error("Could not connect Google Calendar. Please try again.");
            router.replace("/settings?tab=Integrations");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // New user arriving from Google OAuth — no business set up yet.
    // Show only the onboarding form; skip all tabs that require a business ID.
    const isNewUser = !getStoredBusinessId();
    if (isNewUser) {
        return (
            <>
                <PageHeader
                    eyebrow="Welcome to GlamSync"
                    title="Set up your business"
                    description="Tell us about your business to get started."
                />
                <Card className="max-w-4xl p-6 md:p-8">
                    <OnboardingForm editMode={false} />
                </Card>
            </>
        );
    }

    return (
        <>
            <PageHeader
                eyebrow="Make it yours"
                title="Settings"
                description="Shape your workspace around the way you work."
            />

            <div className="mb-6 overflow-x-auto">
                <div className="min-w-max">
                    <Tabs
                        items={TABS as unknown as string[]}
                        active={active}
                        onChange={(v) => setActive(v as Tab)}
                    />
                </div>
            </div>

            <Card className="max-w-4xl p-6 md:p-8">
                <div className="mb-6 flex items-center gap-3">
                    <span className="rounded-xl bg-blush p-3 text-rosePrimary">
                        {tabIcon(active)}
                    </span>
                    <div>
                        <h2 className="font-editorial text-2xl">{active}</h2>
                        <p className="text-sm text-plumSoft">
                            Manage your {active.toLowerCase()}.
                        </p>
                    </div>
                </div>

                {active === "Business Profile" && <OnboardingForm editMode />}
                {active === "Booking Preferences" && <BookingPrefsTab />}
                {active === "Staff Management" && <StaffTab />}
                {active === "Payment Settings" && <PaymentTab />}
                {active === "Notifications" && <NotificationsTab />}
                {active === "Security" && <SecurityTab />}

                {active === "Integrations" && <IntegrationsTab />}

                {active === "Subscription" && <SubscriptionTab />}
            </Card>
        </>
    );
}

export default function SettingsPage() {
    return (
        <Suspense fallback={<div className="h-6 w-32 animate-pulse rounded bg-blush" />}>
            <SettingsPageInner />
        </Suspense>
    );
}
