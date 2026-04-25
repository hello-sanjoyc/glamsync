"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useTheme } from "@/context/ThemeContext";
import {
    Phone,
    Mail,
    MapPin,
    Calendar,
    ArrowLeft,
    FileDown,
    Send,
    Wallet,
    Receipt,
    TimerReset,
    Sparkles,
    Trash,
} from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    formatIsoDate,
    capitalizeWords,
    formatMoney,
} from "@/utility/helper.js";
import {
    showError,
    showInfo,
    showSuccess,
} from "@/components/protected/common/AxToastMessage.jsx";
import { toast } from "react-toastify";
import AppointmentPaymentModal from "@/components/protected/appointments/AppointmentPaymentModal.jsx";
import Image from "next/image";

export default function AppointmentDetailsPage() {
    const { theme } = useTheme();
    const router = useRouter();
    const { id } = useParams();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [apt, setApt] = useState(null);
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [invoiceId, setInvoiceId] = useState(null);

    useEffect(() => {
        if (!id) return;
        const fetchOne = async () => {
            try {
                setLoading(true);
                setError("");
                const data = await apiRequest(
                    `${API_ENDPOINTS.APPOINTMENT_BY_ID}/${id}`,
                    "GET"
                );
                setApt(data?.data || data);
            } catch (e) {
                setError(e.message || "Failed to load appointment");
            } finally {
                setLoading(false);
            }
        };
        fetchOne();
    }, [id]);

    const toastAction = async ({
        toastId,
        action,
        successMessage,
        errorMessage,
    }) => {
        try {
            await action();
            if (successMessage) {
                showSuccess(successMessage);
            }
        } catch (e) {
            showError(e.message || errorMessage || "Something went wrong", {
                autoClose: 4000,
            });
        } finally {
            try {
                toast.dismiss(toastId);
            } catch (_) {}
        }
    };

    const downloadInvoice = async (invNumber) => {
        if (!invNumber) return;
        const toastId = showInfo("Generating invoice...", {
            autoClose: false,
            toastId: "invoice-generating",
        });
        await toastAction({
            toastId,
            action: async () => {
                const blob = await apiRequest(
                    `${API_ENDPOINTS.INVOICE_DOWNLOAD}/${invNumber}`,
                    "GET",
                    null,
                    { responseType: "blob" }
                );
                const url = window.URL.createObjectURL(
                    new Blob([blob], { type: "application/pdf" })
                );
                window.open(url, "_blank", "noopener,noreferrer");
                setTimeout(() => window.URL.revokeObjectURL(url), 10000);
            },
            errorMessage: "Failed to download invoice",
        });
    };

    const sendInvoice = async (invNumber) => {
        if (!invNumber) return;
        const toastId = showInfo("Sending invoice...", {
            autoClose: false,
            toastId: "invoice-sending",
        });
        await toastAction({
            toastId,
            action: async () => {
                const resp = await apiRequest(
                    `${API_ENDPOINTS.INVOICE_SHARE}/${invNumber}`,
                    "GET",
                    null
                );
                showSuccess(resp?.message || "Invoice sent");
            },
            errorMessage: "Failed to send invoice",
        });
    };

    const downloadReceipt = async (receiptNumber) => {
        if (!receiptNumber) return;
        const toastId = showInfo("Generating money receipt...", {
            autoClose: false,
            toastId: "mr-generating",
        });
        await toastAction({
            toastId,
            action: async () => {
                const blob = await apiRequest(
                    `${API_ENDPOINTS.RECEIPT_DOWNLOAD}/${receiptNumber}`,
                    "GET",
                    null,
                    { responseType: "blob" }
                );
                const url = window.URL.createObjectURL(
                    new Blob([blob], { type: "application/pdf" })
                );
                window.open(url, "_blank", "noopener,noreferrer");
                setTimeout(() => window.URL.revokeObjectURL(url), 10000);
            },
            errorMessage: "Failed to download receipt",
        });
    };

    const sendReceipt = async (receiptNumber) => {
        if (!receiptNumber) return;
        const toastId = showInfo("Sending receipt...", {
            autoClose: false,
            toastId: "mr-sending",
        });
        await toastAction({
            toastId,
            action: async () => {
                const resp = await apiRequest(
                    `${API_ENDPOINTS.RECEIPT_SHARE}/${receiptNumber}`,
                    "GET",
                    null
                );
                showSuccess(resp?.message || "Receipt sent");
            },
            errorMessage: "Failed to send receipt",
        });
    };

    const client = apt?.client || {};
    const clientName = client?.name || apt?.client_name || "-";
    const avatar = client?.profile || "/avatar.png";
    const phone = client?.phone || apt?.phone || "-";
    const email = client?.email || apt?.email || "-";
    const addressLine = [apt?.address, apt?.city, apt?.state, apt?.postal_code]
        .filter(Boolean)
        .join(", ");

    const services = Array.isArray(apt?.services) ? apt.services : [];
    const addons = Array.isArray(apt?.addons) ? apt.addons : [];
    const invoice = apt?.invoice ? apt.invoice : null;

    const payments = useMemo(() => {
        if (Array.isArray(apt?.payments)) return apt.payments;
        if (Array.isArray(apt?.payments?.data)) return apt.payments.data;
        return [];
    }, [apt?.payments]);

    const serviceRows = services.map((sv) => ({
        label: sv?.name_snapshot || sv?.name || "Service",
        amount: Number(sv?.price_snapshot ?? sv?.price ?? 0),
        duration: Number(sv?.duration_mins_snapshot ?? sv?.duration ?? 0),
    }));
    const addonRows = addons.map((ad) => ({
        label: ad?.name_snapshot || ad?.name || "Addon",
        amount: Number(ad?.price_snapshot ?? ad?.price ?? 0),
        duration: Number(ad?.duration_mins_snapshot ?? ad?.duration ?? 0),
    }));
    const originalAmt = Number(apt?.original_amt || 0);
    const discountValue = Number(apt?.discount_value || 0);
    const taxPercent = Number(apt?.tax_percent || 0);
    const taxAmt = Number(apt?.tax_amt || 0);
    const totalAmt = Number(apt?.total ?? originalAmt - discountValue + taxAmt);

    const start = apt?.start_at ? new Date(apt.start_at) : null;
    const end = apt?.end_at ? new Date(apt.end_at) : null;
    const dateStr = start
        ? formatIsoDate(apt.start_at, "cccc, dd LLLL", false)
        : "-";
    const timeStr = start
        ? `${formatIsoDate(apt.start_at, "hh.mm a", false)} ${
              end ? `- ${formatIsoDate(apt.end_at, "hh.mm a", false)}` : ""
          }`
        : "-";

    const hasInvoice =
        apt?.has_invoice === true ||
        apt?.has_invoice === 1 ||
        apt?.has_invoice === "1";

    const paidSum = payments.reduce(
        (sum, p) => sum + Number(p?.payment_amount ?? p?.amount ?? 0),
        0
    );
    const amountToPay = Math.max(totalAmt - paidSum, 0);

    const stats = [
        {
            label: "Status",
            value: capitalizeWords(apt?.status || "pending"),
            icon: TimerReset,
        },
        {
            label: "Invoice",
            value: hasInvoice ? "Generated" : "Not issued",
            icon: Receipt,
        },
        {
            label: "Balance",
            value: formatMoney(amountToPay),
            icon: Wallet,
        },
        {
            label: "Total",
            value: formatMoney(totalAmt),
            icon: Sparkles,
        },
    ];

    const contactRows = [
        { label: "Phone", value: phone, icon: Phone },
        { label: "Email", value: email, icon: Mail },
        {
            label: "Location",
            value: addressLine || "Not provided",
            icon: MapPin,
        },
    ];

    return (
        <div className={theme}>
            <div className="relative min-h-screen bg-slate-50/80 px-4 py-10 dark:bg-slate-950">
                <div className="pointer-events-none absolute inset-0 -z-10">
                    <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-r from-fuchsia-200/70 via-white to-indigo-200/60 blur-3xl dark:from-fuchsia-900/30 dark:via-slate-950 dark:to-indigo-900/30" />
                </div>
                <div className="mx-auto max-w-6xl space-y-8">
                    <header className="rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Appointment summary
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    Appointment details
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Track schedule, client context, and billing
                                    in one place.
                                </p>
                            </div>
                            <Link
                                href="/appointments/upcoming"
                                className="inline-flex items-center gap-2 rounded-full border border-fuchsia-200/70 px-6 py-2 text-sm font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500/50 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Back to appointments
                            </Link>
                        </div>
                        <div className="mt-6 grid gap-4 md:grid-cols-4">
                            {stats.map((stat) => (
                                <div
                                    key={stat.label}
                                    className="rounded-3xl border border-slate-100/80 bg-white/70 px-5 py-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70"
                                >
                                    <div className="flex items-center gap-2 text-slate-400">
                                        <stat.icon className="h-4 w-4" />
                                        <span className="text-xs uppercase tracking-[0.2em]">
                                            {stat.label}
                                        </span>
                                    </div>
                                    <p className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
                                        {stat.value}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </header>

                    {loading ? (
                        <div className="rounded-[32px] border border-slate-100/80 bg-white/90 p-6 text-center text-sm text-slate-500 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/80 dark:ring-white/10">
                            Loading appointment...
                        </div>
                    ) : error ? (
                        <div className="rounded-[32px] border border-red-200 bg-red-50 p-6 text-sm font-semibold text-red-600 shadow-xl dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                            {error}
                        </div>
                    ) : (
                        apt && (
                            <>
                                <section className="grid gap-6 lg:grid-cols-[360px,1fr]">
                                    <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Client
                                        </p>
                                        <div className="mt-4 flex items-center gap-3">
                                            <Image
                                                src={avatar}
                                                alt={clientName}
                                                width="64"
                                                height="64"
                                                className="h-16 w-16 rounded-2xl border border-slate-100 object-cover shadow-sm dark:border-slate-800"
                                            />
                                            <div>
                                                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                                                    {clientName ||
                                                        "Unnamed client"}
                                                </h2>
                                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                    {capitalizeWords(
                                                        apt?.status || "pending"
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                            {contactRows.map((row) => (
                                                <div
                                                    key={row.label}
                                                    className="flex items-center gap-2 rounded-2xl border border-slate-100/80 px-3 py-2 dark:border-slate-800/70"
                                                >
                                                    <row.icon className="h-4 w-4 text-slate-400" />
                                                    <div>
                                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                            {row.label}
                                                        </p>
                                                        <p className="font-semibold text-slate-900 dark:text-white">
                                                            {row.value || "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Appointment
                                        </p>
                                        <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-slate-400" />
                                                <div>
                                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                        Date
                                                    </p>
                                                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                        {dateStr}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <TimerReset className="h-4 w-4 text-slate-400" />
                                                <div>
                                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                        Time
                                                    </p>
                                                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                        {timeStr}
                                                    </p>
                                                </div>
                                            </div>
                                            {addressLine && (
                                                <div className="flex items-start gap-2">
                                                    <MapPin className="mt-1 h-4 w-4 text-slate-400" />
                                                    <div>
                                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                            Location
                                                        </p>
                                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                            {addressLine}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            <div className="flex flex-wrap gap-3 pt-4">
                                                {hasInvoice ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                downloadInvoice(
                                                                    invoice?.number
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            <FileDown className="h-4 w-4" />
                                                            Invoice
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                sendInvoice(
                                                                    invoice?.number
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            <Send className="h-4 w-4" />
                                                            Share
                                                        </button>
                                                    </>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.push(
                                                                `/invoices/new/${id}`
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2 text-xs font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                                    >
                                                        Create invoice
                                                    </button>
                                                )}
                                                {amountToPay > 0 && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setInvoiceId(
                                                                    id
                                                                );
                                                                setPaymentOpen(
                                                                    true
                                                                );
                                                            }}
                                                            className="inline-flex items-center gap-2 rounded-full border border-fuchsia-200/70 px-6 py-2 text-sm font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500/50 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                                                        >
                                                            <Wallet className="h-4 w-4" />
                                                            Record payment
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setInvoiceId(
                                                                    id
                                                                );
                                                            }}
                                                            className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-1 text-xs font-semibold text-red-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            <Trash className="h-4 w-4" />
                                                            Cancel
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                <section className="grid gap-6 lg:grid-cols-2">
                                    <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Services & addons
                                        </p>
                                        <div className="mt-4 space-y-4">
                                            <div>
                                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    Services
                                                </h3>
                                                {serviceRows.length ? (
                                                    <ul className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                        {serviceRows.map(
                                                            (row, idx) => (
                                                                <li
                                                                    key={`service-${idx}`}
                                                                    className="flex items-center justify-between rounded-2xl border border-slate-100/80 px-4 py-2 dark:border-slate-800/70"
                                                                >
                                                                    <span>
                                                                        {
                                                                            row.label
                                                                        }
                                                                    </span>
                                                                    <span className="font-semibold text-slate-900 dark:text-white">
                                                                        {formatMoney(
                                                                            row.amount
                                                                        )}
                                                                    </span>
                                                                </li>
                                                            )
                                                        )}
                                                    </ul>
                                                ) : (
                                                    <p className="mt-2 text-sm text-slate-400">
                                                        No services added.
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    Addons
                                                </h3>
                                                {addonRows.length ? (
                                                    <ul className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                        {addonRows.map(
                                                            (row, idx) => (
                                                                <li
                                                                    key={`addon-${idx}`}
                                                                    className="flex items-center justify-between rounded-2xl border border-slate-100/80 px-4 py-2 dark:border-slate-800/70"
                                                                >
                                                                    <span>
                                                                        {
                                                                            row.label
                                                                        }
                                                                    </span>
                                                                    <span className="font-semibold text-slate-900 dark:text-white">
                                                                        {formatMoney(
                                                                            row.amount
                                                                        )}
                                                                    </span>
                                                                </li>
                                                            )
                                                        )}
                                                    </ul>
                                                ) : (
                                                    <p className="mt-2 text-sm text-slate-400">
                                                        No addons added.
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Billing
                                        </p>
                                        <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                            {[
                                                {
                                                    label: "Subtotal",
                                                    value: originalAmt,
                                                },
                                                {
                                                    label: "Discount",
                                                    value: -discountValue,
                                                },
                                                {
                                                    label: `Tax (${taxPercent.toFixed(
                                                        2
                                                    )}%)`,
                                                    value: taxAmt,
                                                },
                                            ].map((row) => (
                                                <div
                                                    key={row.label}
                                                    className="flex items-center justify-between rounded-2xl border border-slate-100/80 px-4 py-2 dark:border-slate-800/70"
                                                >
                                                    <span>{row.label}</span>
                                                    <span className="font-semibold text-slate-900 dark:text-white">
                                                        {formatMoney(row.value)}
                                                    </span>
                                                </div>
                                            ))}
                                            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                                                <span>Total</span>
                                                <span>
                                                    {formatMoney(totalAmt)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between rounded-2xl border border-slate-100/80 px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-800/70 dark:text-slate-200">
                                                <span>Amount received</span>
                                                <span>
                                                    {formatMoney(paidSum)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between rounded-2xl border border-slate-100/80 px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-800/70 dark:text-slate-200">
                                                <span>Balance</span>
                                                <span>
                                                    {formatMoney(amountToPay)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {payments.length > 0 && (
                                    <section className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Payment history
                                        </p>
                                        <div className="mt-4 overflow-x-auto">
                                            <table className="min-w-full divide-y divide-slate-100 text-sm text-slate-600 dark:divide-slate-800 dark:text-slate-300">
                                                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:bg-slate-900/80 dark:text-slate-400">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left">
                                                            Payment date
                                                        </th>
                                                        <th className="px-4 py-3 text-left">
                                                            MR number
                                                        </th>
                                                        <th className="px-4 py-3 text-right">
                                                            Amount
                                                        </th>
                                                        <th className="px-4 py-3 text-center">
                                                            Method
                                                        </th>
                                                        <th className="px-4 py-3 text-center">
                                                            Receipt
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100/80 dark:divide-slate-800/70">
                                                    {payments.map(
                                                        (row, idx) => (
                                                            <tr
                                                                key={`${
                                                                    row.receipt_no ||
                                                                    idx
                                                                }`}
                                                                className="bg-white/60 dark:bg-transparent"
                                                            >
                                                                <td className="px-4 py-3">
                                                                    {formatIsoDate(
                                                                        row.payment_date,
                                                                        "dd-MMM-yyyy",
                                                                        false
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    {row.receipt_no ||
                                                                        "—"}
                                                                </td>
                                                                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                                                                    {formatMoney(
                                                                        row.payment_amount
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-center">
                                                                    {capitalizeWords(
                                                                        row.payment_mode
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-center">
                                                                    <div className="flex items-center justify-center gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                downloadReceipt(
                                                                                    row?.receipt_no
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                                        >
                                                                            <FileDown className="h-4 w-4" />
                                                                            Download
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                sendReceipt(
                                                                                    row?.receipt_no
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                                        >
                                                                            <Send className="h-4 w-4" />
                                                                            Share
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                )}
                            </>
                        )
                    )}
                </div>
            </div>

            <AppointmentPaymentModal
                open={paymentOpen}
                onClose={() => setPaymentOpen(false)}
                invoiceId={invoiceId}
                seed={{
                    amount: String(apt?.original_amt ?? ""),
                    tax_percent: String(apt?.tax_percent ?? ""),
                    discount_value: String(apt?.discount_value ?? ""),
                    total: String(apt?.total ?? ""),
                }}
            />
        </div>
    );
}
