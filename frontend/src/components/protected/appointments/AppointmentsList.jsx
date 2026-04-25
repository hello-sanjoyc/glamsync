"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ReceiptText, View, Wallet } from "lucide-react";
import AppointmentPaymentModal from "@/components/protected/appointments/AppointmentPaymentModal.jsx";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    formatIsoDate,
    formatMoney,
    resolveStatusClass,
    capitaliseFirstLetter,
} from "@/utility/helper.js";

export default function AppointmentsList({ status = "upcoming" }) {
    const router = useRouter();
    const [list, setList] = useState([]);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [invoiceId, setInvoiceId] = useState(null);

    const getInvoice = async (id) => {
        if (!id) return;
        try {
            const resp = await apiRequest(
                `${API_ENDPOINTS.APPOINTMENT_INVOICE}/${id}`,
                "GET"
            );
            const url = resp?.url || resp?.data?.url || resp;
            if (url && typeof window !== "undefined") {
                window.open(url, "_blank", "noopener,noreferrer");
            }
        } catch (err) {
            console.error("Invoice fetch failed:", err);
        }
    };

    const getPayment = (id) => {
        if (!id) return;
        setInvoiceId(id);
        setPaymentOpen(true);
    };

    const PAGE_SIZE = 10;

    const fetchAppointments = async (pageNum = 1, query = "") => {
        try {
            setLoading(true);
            setError("");
            const url = `${
                API_ENDPOINTS.APPOINTMENTS_BY_ARTIST
            }?status=${encodeURIComponent(
                status
            )}&page=${pageNum}&search=${encodeURIComponent(query)}`;
            const response = await apiRequest(url, "GET");
            const rows = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response)
                ? response
                : [];
            setList(rows);
            const apiTotalPages =
                typeof response?.totalPages === "number"
                    ? response.totalPages
                    : null;
            const totalRecords =
                typeof response?.totalRecords === "number"
                    ? response.totalRecords
                    : null;
            const derivedPages =
                totalRecords !== null
                    ? Math.ceil(Math.max(totalRecords, 0) / (PAGE_SIZE || 1))
                    : 1;
            setTotalPages(
                apiTotalPages && apiTotalPages > 0
                    ? apiTotalPages
                    : Math.max(derivedPages, 1)
            );
        } catch (err) {
            setError(err.message || `Failed to load ${status} appointments`);
            setList([]);
            setTotalPages(1);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments(page, search);
    }, [page, search, status]);

    const title =
        status === "completed"
            ? "Completed Appointments"
            : "Upcoming Appointments";
    const subtitle =
        status === "completed"
            ? "Appointments that have wrapped with your clients"
            : "Your next scheduled commitments";
    const normalizedTotalPages = Math.max(totalPages || 1, 1);
    const highlightCards = [
        {
            label: "Appointments in view",
            value: loading ? "..." : list.length || 0,
            subtext: "Per page",
        },
        {
            label: "Page progress",
            value: `${page} / ${normalizedTotalPages}`,
            subtext: "Current / total",
        },
        {
            label: "Search filter",
            value: search ? `"${search}"` : "None",
            subtext: search ? "Filtered results" : "All appointments",
        },
    ];
    const isEmptyState = !loading && list.length === 0;
    const handleClearSearch = () => setSearch("");

    const buildInvoiceId = (apt) =>
        apt?.invoice_id ||
        apt?.invoiceId ||
        apt?.invoice?.id ||
        apt?.invoice?.invoice_id ||
        apt?.invoice?.invoiceId ||
        null;

    const renderDesktopTable = () => (
        <div className="hidden overflow-hidden rounded-[28px] border border-slate-100/80 bg-white/90 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5 md:block">
            <table className="min-w-full divide-y divide-slate-100 text-sm text-slate-600 dark:divide-slate-800 dark:text-slate-300">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:bg-slate-900/80 dark:text-slate-400">
                    <tr>
                        <th className="px-6 py-4 text-left">Date</th>
                        <th className="px-6 py-4 text-left">Client</th>
                        <th className="px-6 py-4 text-left">Service</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-right">Total</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 dark:divide-slate-800/70">
                    {list.map((apt) => {
                        const serviceName =
                            Array.isArray(apt.services) &&
                            apt.services.length > 0
                                ? apt.services[0]?.name_snapshot
                                : apt.service_name || "-";
                        const clientId = apt.client?.id || apt.client_id || "-";
                        const clientName =
                            apt.client?.name || apt.client_name || "-";
                        const clientAvatar =
                            apt.client?.profile || "/avatar.png";
                        const total = apt.total ?? 0;
                        const statusValue = (apt.status || status || "")
                            .toString()
                            .toLowerCase();
                        const invoiceToken = buildInvoiceId(apt);

                        return (
                            <tr
                                key={apt.id}
                                className="group bg-white/60 transition hover:bg-fuchsia-50/60 dark:bg-transparent dark:hover:bg-white/5"
                            >
                                <td className="px-6 py-5">
                                    <div className="flex flex-col text-slate-800 dark:text-slate-100">
                                        {apt.start_at
                                            ? formatIsoDate(
                                                  apt.start_at,
                                                  "LLL dd, yyyy",
                                                  false
                                              )
                                            : "—"}
                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                            {apt.start_at
                                                ? formatIsoDate(
                                                      apt.start_at,
                                                      "h:mm a",
                                                      false
                                                  )
                                                : "—"}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-5">
                                    <div className="flex items-center gap-3">
                                        <img
                                            src={clientAvatar}
                                            alt={clientName}
                                            className="h-10 w-10 rounded-2xl border border-slate-100 object-cover dark:border-slate-800"
                                        />
                                        <div>
                                            <Link
                                                href={`/clients/${clientId}`}
                                                className="font-semibold text-slate-900 transition hover:text-fuchsia-600 dark:text-white"
                                            >
                                                {clientName}
                                            </Link>
                                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                                {apt.client?.email ||
                                                    apt.client_email ||
                                                    ""}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-5 text-slate-600 dark:text-slate-200">
                                    {serviceName}
                                </td>
                                <td className="px-6 py-5 text-center">
                                    <span
                                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${resolveStatusClass(
                                            statusValue
                                        )}`}
                                    >
                                        {capitaliseFirstLetter(
                                            statusValue || status
                                        )}
                                    </span>
                                </td>
                                <td className="px-6 py-5 text-right font-semibold text-slate-900 dark:text-white">
                                    {formatMoney(total)}
                                </td>
                                <td className="px-6 py-5">
                                    <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-300">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.push(
                                                    `/appointments/${apt.id}`
                                                )
                                            }
                                            className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                        >
                                            <View className="mr-1 h-4 w-4" />
                                            View
                                        </button>
                                        {invoiceToken && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        getInvoice(invoiceToken)
                                                    }
                                                    className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                >
                                                    <ReceiptText className="mr-1 h-4 w-4" />
                                                    Invoice
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        getPayment(invoiceToken)
                                                    }
                                                    className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                >
                                                    <Wallet className="mr-1 h-4 w-4" />
                                                    Pay
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    const renderMobileCards = () => (
        <div className="space-y-4 md:hidden">
            {list.map((apt) => {
                const serviceName =
                    Array.isArray(apt.services) && apt.services.length > 0
                        ? apt.services[0]?.name_snapshot
                        : apt.service_name || "-";
                const clientId = apt.client?.id || apt.client_id || "-";
                const clientName = apt.client?.name || apt.client_name || "-";
                const clientAvatar = apt.client?.profile || "/avatar.png";
                const total = apt.total ?? 0;
                const statusValue = (apt.status || status || "")
                    .toString()
                    .toLowerCase();
                const invoiceToken = buildInvoiceId(apt);

                return (
                    <div
                        key={apt.id}
                        className="rounded-[28px] border border-slate-100/80 bg-white/90 p-5 shadow-lg ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5"
                    >
                        <div className="flex items-center gap-3">
                            <img
                                src={clientAvatar}
                                alt={clientName}
                                className="h-12 w-12 rounded-2xl border border-slate-100 object-cover dark:border-slate-800"
                            />
                            <div>
                                <Link
                                    href={`/clients/${clientId}`}
                                    className="text-base font-semibold text-slate-900 hover:text-fuchsia-600 dark:text-white"
                                >
                                    {clientName}
                                </Link>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    {serviceName}
                                </p>
                            </div>
                            <span
                                className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${resolveStatusClass(
                                    statusValue
                                )}`}
                            >
                                {statusValue || status}
                            </span>
                        </div>
                        <div className="mt-4 grid gap-2 text-sm text-slate-500 dark:text-slate-300">
                            <div className="flex justify-between">
                                <span>Date</span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                    {apt.start_at
                                        ? formatIsoDate(
                                              apt.start_at,
                                              "LLL dd, yyyy",
                                              false
                                          )
                                        : "—"}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>Time</span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                    {apt.start_at
                                        ? formatIsoDate(
                                              apt.start_at,
                                              "h:mm a",
                                              false
                                          )
                                        : "—"}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>Total</span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                    {formatMoney(total)}
                                </span>
                            </div>
                        </div>
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                            <button
                                type="button"
                                onClick={() =>
                                    router.push(`/appointments/${apt.id}`)
                                }
                                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                <View className="mr-1 h-4 w-4" />
                                View details
                            </button>
                            {invoiceToken && (
                                <button
                                    type="button"
                                    onClick={() => getInvoice(invoiceToken)}
                                    className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                    <ReceiptText className="mr-1 h-4 w-4" />
                                    Invoice
                                </button>
                            )}
                            {invoiceToken && (
                                <button
                                    type="button"
                                    onClick={() => getPayment(invoiceToken)}
                                    className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:col-span-2"
                                >
                                    <Wallet className="mr-1 h-4 w-4" />
                                    Record payment
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );

    return (
        <>
            <div className="relative min-h-screen bg-slate-50/80 px-4 py-10 dark:bg-slate-950">
                <div className="pointer-events-none absolute inset-0 -z-10">
                    <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-r from-fuchsia-200/70 via-white to-indigo-200/60 blur-3xl dark:from-fuchsia-900/30 dark:via-slate-950 dark:to-indigo-900/30" />
                </div>
                <div className="mx-auto max-w-6xl space-y-8">
                    <header className="rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Appointment workspace
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    {title}
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {subtitle}
                                </p>
                            </div>
                        </div>
                        <div className="mt-6 grid gap-4 md:grid-cols-3">
                            {highlightCards.map((card) => (
                                <div
                                    key={card.label}
                                    className="rounded-3xl border border-slate-100/80 bg-white/70 px-5 py-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70"
                                >
                                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        {card.label}
                                    </p>
                                    <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                                        {card.value}
                                    </p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                        {card.subtext}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </header>

                    <section className="rounded-[32px] bg-white/95 p-8 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="grid gap-6 md:grid-cols-[2fr,1fr]">
                            <div className="rounded-[28px] border border-slate-100/80 bg-white/80 p-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70">
                                <div className="relative flex items-center">
                                    <Search className="absolute left-4 h-4 w-4 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search by client, service, or note"
                                        className="w-full rounded-[24px] border border-transparent bg-transparent pl-12 pr-24 text-sm font-medium text-slate-600 placeholder:text-slate-400 focus:border-fuchsia-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-200 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            onClick={handleClearSearch}
                                            className="absolute right-3 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {error && (
                            <p className="mt-6 rounded-[28px] border border-red-200 bg-red-50 px-6 py-4 text-sm font-medium text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                                {error}
                            </p>
                        )}

                        <div className="mt-8 space-y-6">
                            {loading ? (
                                <div className="rounded-[28px] border border-dashed border-slate-200 px-6 py-12 text-center text-sm font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                                    Fetching your appointments...
                                </div>
                            ) : isEmptyState ? (
                                <div className="rounded-[28px] border border-dashed border-slate-200 px-6 py-12 text-center text-sm font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                                    {status === "completed"
                                        ? "No completed appointments yet."
                                        : "No upcoming appointments yet. Try adjusting your search."}
                                </div>
                            ) : (
                                <>
                                    {renderDesktopTable()}
                                    {renderMobileCards()}
                                </>
                            )}
                        </div>

                        <div className="mt-8 rounded-[28px] border border-slate-100/80 bg-gradient-to-r from-fuchsia-50 to-purple-50 px-6 py-4 shadow-inner dark:border-slate-800/70 dark:from-fuchsia-900/30 dark:to-purple-900/20">
                            <div className="flex flex-wrap items-center gap-3">
                                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                    Page {page} of {Math.max(totalPages, 1)}
                                </p>
                                <div className="ml-auto flex flex-1 justify-end gap-3 sm:flex-none">
                                    <button
                                        onClick={() =>
                                            setPage((p) => Math.max(1, p - 1))
                                        }
                                        disabled={page === 1}
                                        className="flex flex-1 items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none sm:px-5"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() =>
                                            setPage((p) =>
                                                Math.min(totalPages, p + 1)
                                            )
                                        }
                                        disabled={page === totalPages}
                                        className="flex flex-1 items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none sm:px-5"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <AppointmentPaymentModal
                open={paymentOpen}
                onClose={() => setPaymentOpen(false)}
                invoiceId={invoiceId}
            />
        </>
    );
}
