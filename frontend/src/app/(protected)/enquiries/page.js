"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    CalendarPlus,
    Download,
    Mail,
    Phone,
    Plus,
    Search,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatIsoDate } from "@/utility/helper.js";

const statusStyles = {
    pending: {
        bg: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200",
        label: "Pending",
    },
    converted: {
        bg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200",
        label: "Converted",
    },
    rejected: {
        bg: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200",
        label: "Rejected",
    },
};

export default function ListEnquiryPage() {
    const router = useRouter();
    const { theme } = useTheme();
    const [enquiries, setEnquiries] = useState([]);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);

    const fetchEnquiries = async (pageValue = 1, query = "") => {
        try {
            setLoading(true);
            const response = await apiRequest(
                `${API_ENDPOINTS.ENQUIRIES_BY_ARTIST}?page=${pageValue}&search=${query}`,
                "GET"
            );
            const payload = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response)
                ? response
                : [];
            setEnquiries(payload);
            const apiTotalPages =
                typeof response?.totalPages === "number"
                    ? response.totalPages
                    : null;
            setTotalPages(
                Number.isFinite(apiTotalPages) && apiTotalPages > 0
                    ? apiTotalPages
                    : 1
            );
        } catch (err) {
            console.error("Error fetching enquiries", err);
            setEnquiries([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEnquiries(page, search);
    }, [page, search]);

    const pendingCount = enquiries.filter(
        (enq) => enq.status === "pending"
    ).length;

    const highlightCards = [
        {
            label: "Enquiries in view",
            value: loading ? "..." : enquiries.length || 0,
            subtext: "Per page",
        },
        {
            label: "Awaiting reply",
            value: loading ? "..." : pendingCount,
            subtext: "Status pending",
        },
        {
            label: "Search filter",
            value: search ? `"${search}"` : "None",
            subtext: search ? "Filtered results" : "All enquiries",
        },
    ];

    const isEmptyState = !loading && enquiries.length === 0;

    const handleClearSearch = () => setSearch("");

    const handleConvert = (enquiry) => {
        if (typeof window !== "undefined") {
            try {
                localStorage.setItem(
                    "enquiryDraft",
                    JSON.stringify({
                        name: enquiry.name,
                        email: enquiry.email,
                        phone: enquiry.phone,
                        desired_at: enquiry.desired_at,
                        service_id: enquiry.service_id,
                        notes: enquiry.notes,
                    })
                );
            } catch (_) {
                // ignore storage errors
            }
        }
        router.push("/appointments/new");
    };

    const renderDesktopTable = () => (
        <div className="hidden overflow-hidden rounded-[28px] border border-slate-100/80 bg-white/90 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5 md:block">
            <table className="min-w-full divide-y divide-slate-100 text-sm text-slate-600 dark:divide-slate-800 dark:text-slate-300">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:bg-slate-900/80 dark:text-slate-400">
                    <tr>
                        <th className="px-6 py-4 text-left">Prospect</th>
                        <th className="px-6 py-4 text-left">Contact</th>
                        <th className="px-6 py-4 text-center">Desired slot</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 dark:divide-slate-800/70">
                    {enquiries.map((enquiry) => {
                        const status = enquiry.status || "pending";
                        const statusTheme =
                            statusStyles[status] || statusStyles.pending;
                        const desiredDisplay = enquiry.desired_at
                            ? formatIsoDate(
                                  enquiry.desired_at,
                                  "h:mm a, LLL dd, yyyy",
                                  true
                              )
                            : "Not provided";
                        const serviceLabel =
                            enquiry.service?.name ||
                            enquiry.service_name ||
                            enquiry.service?.label ||
                            "No service tagged";
                        return (
                            <tr
                                key={
                                    enquiry.id ||
                                    `${enquiry.name}-${desiredDisplay}`
                                }
                                className="bg-white/60 transition hover:bg-fuchsia-50/60 dark:bg-transparent dark:hover:bg-white/5"
                            >
                                <td className="px-6 py-5">
                                    <div>
                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                            {enquiry.name || "Unnamed enquiry"}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {serviceLabel}
                                        </p>
                                    </div>
                                </td>
                                <td className="px-6 py-5 text-sm">
                                    <div className="flex flex-col gap-1">
                                        <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200">
                                            <Phone className="h-3.5 w-3.5" />
                                            {enquiry.phone || "Not added"}
                                        </span>
                                        <span className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                            <Mail className="h-3.5 w-3.5" />
                                            {enquiry.email || "Not added"}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-5 text-center text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {desiredDisplay}
                                </td>
                                <td className="px-6 py-5 text-center">
                                    <span
                                        className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${statusTheme.bg}`}
                                    >
                                        {statusTheme.label}
                                    </span>
                                </td>
                                <td className="px-6 py-5 text-center">
                                    <button
                                        type="button"
                                        onClick={() => handleConvert(enquiry)}
                                        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                    >
                                        <CalendarPlus className="h-4 w-4" />
                                        Convert
                                    </button>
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
            {enquiries.map((enquiry) => {
                const status = enquiry.status || "pending";
                const statusTheme =
                    statusStyles[status] || statusStyles.pending;
                const desiredDisplay = enquiry.desired_at
                    ? formatIsoDate(
                          enquiry.desired_at,
                          "h:mm a, LLL dd, yyyy",
                          true
                      )
                    : "Not provided";
                return (
                    <div
                        key={enquiry.id || `${enquiry.name}-${desiredDisplay}`}
                        className="rounded-[28px] border border-slate-100/80 bg-white/90 p-5 shadow-lg ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-base font-semibold text-slate-900 dark:text-white">
                                    {enquiry.name || "Unnamed enquiry"}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    {enquiry.service?.name ||
                                        enquiry.service_name ||
                                        "No service tagged"}
                                </p>
                            </div>
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTheme.bg}`}
                            >
                                {statusTheme.label}
                            </span>
                        </div>
                        <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                            <div className="inline-flex items-center gap-2">
                                <Phone className="h-4 w-4" />
                                {enquiry.phone || "Not added"}
                            </div>
                            <div className="inline-flex items-center gap-2">
                                <Mail className="h-4 w-4" />
                                {enquiry.email || "Not added"}
                            </div>
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Desired slot
                            </p>
                            <p className="font-medium text-slate-800 dark:text-slate-100">
                                {desiredDisplay}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleConvert(enquiry)}
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                        >
                            <CalendarPlus className="h-4 w-4" />
                            Convert to booking
                        </button>
                    </div>
                );
            })}
        </div>
    );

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
                                    Lead tracker
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    Enquiries
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Every prospect that touches your studio
                                    funnel lives here.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <Link
                                    href="/enquiries/new"
                                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add enquiry
                                </Link>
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
                        <div className="rounded-[28px] border border-slate-100/80 bg-white/80 p-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70">
                            <div className="relative flex items-center">
                                <Search className="absolute left-4 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name, email, phone..."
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

                        <div className="mt-8 space-y-6">
                            {loading ? (
                                <div className="rounded-[28px] border border-dashed border-slate-200 px-6 py-12 text-center text-sm font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                                    Fetching enquiries...
                                </div>
                            ) : isEmptyState ? (
                                <div className="rounded-[28px] border border-dashed border-slate-200 px-6 py-12 text-center text-sm font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                                    No enquiries match your filters yet. Try a
                                    different search or add a new enquiry.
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
        </div>
    );
}
