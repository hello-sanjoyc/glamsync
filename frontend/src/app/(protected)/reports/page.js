"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatMoney, formatIsoDate } from "@/utility/helper";

const GROUP_OPTIONS = [
    { label: "Daily", value: "day" },
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Quarterly", value: "quarter" },
    { label: "Yearly", value: "year" },
];

const STATUS_OPTIONS = [
    { label: "All", value: "all" },
    { label: "Pending", value: "pending" },
    { label: "Scheduled", value: "scheduled" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
];

const PAYMENT_STATUS_OPTIONS = [
    { label: "All", value: "all" },
    { label: "Unpaid", value: "unpaid" },
    { label: "Partial", value: "partial" },
    { label: "Paid", value: "paid" },
];

const PAYMENT_MODE_OPTIONS = [
    { label: "All", value: "all" },
    { label: "Cash", value: "cash" },
    { label: "UPI", value: "upi" },
    { label: "Card", value: "card" },
    { label: "Bank", value: "bank" },
    { label: "Other", value: "other" },
];

const defaultAppointmentFilters = {
    from: "",
    to: "",
    group: "month",
    status: "all",
    payment_status: "all",
};

const defaultPaymentFilters = {
    from: "",
    to: "",
    group: "month",
    mode: "all",
};

const buildQuery = (filters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
        if (!value || value === "all") return;
        params.append(key, value);
    });
    return params.toString();
};

const cardClass =
    "rounded-3xl border border-slate-100/80 bg-white/80 px-5 py-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70";

export default function ReportsPage() {
    const { theme } = useTheme();

    const [analyticsAdvanced, setAnalyticsAdvanced] = useState(false);
    const [appointmentFilters, setAppointmentFilters] = useState(
        defaultAppointmentFilters
    );
    const [paymentFilters, setPaymentFilters] = useState(defaultPaymentFilters);

    const [appointmentReport, setAppointmentReport] = useState(null);
    const [paymentReport, setPaymentReport] = useState(null);

    const [appointmentLoading, setAppointmentLoading] = useState(true);
    const [paymentLoading, setPaymentLoading] = useState(true);

    const [appointmentError, setAppointmentError] = useState("");
    const [paymentError, setPaymentError] = useState("");

    const fetchAppointmentReport = async (filters) => {
        try {
            setAppointmentLoading(true);
            setAppointmentError("");
            const query = buildQuery(filters);
            const response = await apiRequest(
                `${API_ENDPOINTS.REPORT_APPOINTMENTS}${
                    query ? `?${query}` : ""
                }`,
                "GET"
            );
            setAppointmentReport(response || null);
        } catch (err) {
            setAppointmentError(
                err.message || "Failed to load appointment report"
            );
            setAppointmentReport(null);
        } finally {
            setAppointmentLoading(false);
        }
    };

    const fetchPaymentReport = async (filters) => {
        try {
            setPaymentLoading(true);
            setPaymentError("");
            const query = buildQuery(filters);
            const response = await apiRequest(
                `${API_ENDPOINTS.REPORT_PAYMENTS}${query ? `?${query}` : ""}`,
                "GET"
            );
            setPaymentReport(response || null);
        } catch (err) {
            setPaymentError(err.message || "Failed to load payment report");
            setPaymentReport(null);
        } finally {
            setPaymentLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointmentReport(appointmentFilters);
    }, [appointmentFilters]);

    useEffect(() => {
        fetchPaymentReport(paymentFilters);
    }, [paymentFilters]);

    useEffect(() => {
        const fetchPlan = async () => {
            try {
                const profile = await apiRequest(API_ENDPOINTS.PROFILE, "GET");
                const flag = Boolean(
                    profile?.subscription?.plan?.analytics_advanced
                );
                setAnalyticsAdvanced(flag);
            } catch (_) {
                setAnalyticsAdvanced(false);
            }
        };
        fetchPlan();
    }, []);

    const appointmentOverviewCards = useMemo(() => {
        if (!appointmentReport?.overview) return [];
        const overview = appointmentReport.overview;
        return [
            {
                label: "Total Appointments",
                value: overview.total_appointments,
                subtext: "Selected window",
            },
            {
                label: "Total Revenue",
                value: formatMoney(overview.total_revenue || 0),
                subtext: "Before refunds",
            },
            {
                label: "Paid",
                value: formatMoney(overview.total_paid || 0),
                subtext: "Captured payments",
            },
            {
                label: "Outstanding",
                value: formatMoney(overview.total_outstanding || 0),
                subtext: "Pending balance",
            },
            {
                label: "Avg. Booking Value",
                value: formatMoney(overview.average_booking_value || 0),
                subtext: "Revenue / booking",
            },
        ];
    }, [appointmentReport]);

    const paymentOverviewCards = useMemo(() => {
        if (!paymentReport?.overview) return [];
        const overview = paymentReport.overview;
        return [
            {
                label: "Payments Logged",
                value: overview.payment_count,
                subtext: "Selected window",
            },
            {
                label: "Total Received",
                value: formatMoney(overview.total_received || 0),
                subtext: "Captured inflow",
            },
            {
                label: "Average Payment",
                value: formatMoney(overview.average_payment_value || 0),
                subtext: "Amount / payment",
            },
        ];
    }, [paymentReport]);

    const handleAppointmentFilter = (evt) => {
        const { name, value } = evt.target;
        setAppointmentFilters((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handlePaymentFilter = (evt) => {
        const { name, value } = evt.target;
        setPaymentFilters((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const resetAppointmentFilters = () =>
        setAppointmentFilters(defaultAppointmentFilters);
    const resetPaymentFilters = () => setPaymentFilters(defaultPaymentFilters);

    return (
        <div
            className={`${theme} min-h-screen bg-slate-50/80 dark:bg-slate-950 px-4 py-10`}
        >
            <div className="mx-auto max-w-6xl">
                <header className="mb-10">
                    <h1 className="mt-2 text-4xl font-black text-slate-900 dark:text-white">
                        Performance Reports
                    </h1>
                    <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
                        Monitor conversions, revenue, and payment health for any
                        time window.
                    </p>
                </header>

                <section className="space-y-6 rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                Appointment analytics
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Total bookings, revenue, status, and geography
                                split.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={resetAppointmentFilters}
                            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Reset filters
                        </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-4">
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            From
                            <input
                                type="date"
                                name="from"
                                value={appointmentFilters.from}
                                onChange={handleAppointmentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            To
                            <input
                                type="date"
                                name="to"
                                value={appointmentFilters.to}
                                onChange={handleAppointmentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            Group by
                            <select
                                name="group"
                                value={appointmentFilters.group}
                                onChange={handleAppointmentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                                {GROUP_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            Status
                            <select
                                name="status"
                                value={appointmentFilters.status}
                                onChange={handleAppointmentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500 md:col-span-2">
                            Payment status
                            <select
                                name="payment_status"
                                value={appointmentFilters.payment_status}
                                onChange={handleAppointmentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                                {PAYMENT_STATUS_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {appointmentError ? (
                        <p className="text-sm text-rose-600">
                            {appointmentError}
                        </p>
                    ) : (
                        <>
                            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                                {appointmentLoading
                                    ? Array.from({ length: 5 }).map(
                                          (_, idx) => (
                                              <div
                                                  key={`appt-skeleton-${idx}`}
                                                  className={`${cardClass} animate-pulse`}
                                              >
                                                  <div className="h-4 w-1/2 rounded-full bg-slate-200 dark:bg-slate-700" />
                                                  <div className="mt-4 h-6 w-3/4 rounded-full bg-slate-200 dark:bg-slate-700" />
                                              </div>
                                          )
                                      )
                                    : appointmentOverviewCards.map((card) => (
                                          <div
                                              key={card.label}
                                              className={cardClass}
                                          >
                                              <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                  {card.label}
                                              </p>
                                              <p className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
                                                  {card.value}
                                              </p>
                                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                                  {card.subtext}
                                              </p>
                                          </div>
                                      ))}
                            </div>

                            <div className="grid gap-6 lg:grid-cols-2">
                                {analyticsAdvanced ? (
                                    <>
                                        <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/70 p-5 dark:border-slate-800/70 dark:bg-slate-900/50">
                                            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                Status breakdown
                                            </h3>
                                            {appointmentLoading ? (
                                                <p className="mt-4 text-sm text-slate-500">
                                                    Loading status split...
                                                </p>
                                            ) : (
                                                <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                    {STATUS_OPTIONS.filter(
                                                        (item) =>
                                                            item.value !== "all"
                                                    ).map((option) => (
                                                        <li
                                                            key={option.value}
                                                            className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 dark:bg-slate-900/60"
                                                        >
                                                            <span>
                                                                {option.label}
                                                            </span>
                                                            <span className="font-semibold">
                                                                {appointmentReport
                                                                    ?.status_breakdown?.[
                                                                    option.value
                                                                ] || 0}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>

                                        <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/70 p-5 dark:border-slate-800/70 dark:bg-slate-900/50">
                                            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                Payment status
                                            </h3>
                                            {appointmentLoading ? (
                                                <p className="mt-4 text-sm text-slate-500">
                                                    Loading payment status...
                                                </p>
                                            ) : (
                                                <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                    {PAYMENT_STATUS_OPTIONS.filter(
                                                        (item) =>
                                                            item.value !== "all"
                                                    ).map((option) => (
                                                        <li
                                                            key={option.value}
                                                            className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 dark:bg-slate-900/60"
                                                        >
                                                            <span>
                                                                {option.label}
                                                            </span>
                                                            <span className="font-semibold">
                                                                {appointmentReport
                                                                    ?.payment_status_breakdown?.[
                                                                    option.value
                                                                ] || 0}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div className="md:col-span-2 rounded-[28px] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-900/30 dark:text-amber-100">
                                        Advanced appointment analytics are
                                        available on plans with advanced
                                        analytics.
                                    </div>
                                )}
                            </div>

                            {analyticsAdvanced ? (
                                <div className="rounded-[28px] border border-slate-100/80 bg-white/80 p-5 shadow-xl dark:border-slate-800/70 dark:bg-slate-900/70">
                                    <div className="flex flex-col gap-2">
                                        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Timeline
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Bucketed by {appointmentFilters.group}
                                        </p>
                                    </div>
                                    {appointmentLoading ? (
                                        <p className="mt-4 text-sm text-slate-500">
                                            Loading timeline…
                                        </p>
                                    ) : (
                                        <div className="mt-4 overflow-x-auto">
                                            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                                <thead className="text-left text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                    <tr>
                                                        <th className="py-3">
                                                            Bucket
                                                        </th>
                                                        <th className="py-3">
                                                            Appointments
                                                        </th>
                                                        <th className="py-3">
                                                            Completed
                                                        </th>
                                                        <th className="py-3">
                                                            Paid
                                                        </th>
                                                        <th className="py-3 text-right">
                                                            Revenue
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                    {appointmentReport?.timeline
                                                        ?.length ? (
                                                        appointmentReport.timeline.map(
                                                            (row) => (
                                                                <tr
                                                                    key={
                                                                        row.bucket
                                                                    }
                                                                >
                                                                    <td className="py-3">
                                                                        {
                                                                            row.bucket
                                                                        }
                                                                    </td>
                                                                    <td className="py-3">
                                                                        {
                                                                            row.appointment_count
                                                                        }
                                                                    </td>
                                                                    <td className="py-3">
                                                                        {
                                                                            row.completed_count
                                                                        }
                                                                    </td>
                                                                    <td className="py-3">
                                                                        {
                                                                            row.paid_count
                                                                        }
                                                                    </td>
                                                                    <td className="py-3 text-right font-semibold">
                                                                        {formatMoney(
                                                                            row.total_amount ||
                                                                                0
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )
                                                    ) : (
                                                        <tr>
                                                            <td
                                                                colSpan={5}
                                                                className="py-6 text-center text-sm text-slate-500"
                                                            >
                                                                No timeline data for
                                                                the selected
                                                                filters.
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            ) : null}
                        </>
                    )}
                </section>

                <section className="mt-10 space-y-6 rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                Payment analytics
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Track collected inflow, mode split, and most
                                recent receipts.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={resetPaymentFilters}
                            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Reset filters
                        </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-4">
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            From
                            <input
                                type="date"
                                name="from"
                                value={paymentFilters.from}
                                onChange={handlePaymentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            To
                            <input
                                type="date"
                                name="to"
                                value={paymentFilters.to}
                                onChange={handlePaymentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            Group by
                            <select
                                name="group"
                                value={paymentFilters.group}
                                onChange={handlePaymentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                                {GROUP_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col text-xs font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                            Payment mode
                            <select
                                name="mode"
                                value={paymentFilters.mode}
                                onChange={handlePaymentFilter}
                                className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                                {PAYMENT_MODE_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {paymentError ? (
                        <p className="text-sm text-rose-600">{paymentError}</p>
                    ) : (
                        <>
                            <div className="grid gap-4 md:grid-cols-3">
                                {paymentLoading
                                    ? Array.from({ length: 3 }).map(
                                          (_, idx) => (
                                              <div
                                                  key={`payment-skeleton-${idx}`}
                                                  className={`${cardClass} animate-pulse`}
                                              >
                                                  <div className="h-4 w-1/2 rounded-full bg-slate-200 dark:bg-slate-700" />
                                                  <div className="mt-4 h-6 w-3/4 rounded-full bg-slate-200 dark:bg-slate-700" />
                                              </div>
                                          )
                                      )
                                    : paymentOverviewCards.map((card) => (
                                          <div
                                              key={card.label}
                                              className={cardClass}
                                          >
                                              <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                  {card.label}
                                              </p>
                                              <p className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
                                                  {card.value}
                                              </p>
                                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                                  {card.subtext}
                                              </p>
                                          </div>
                                      ))}
                            </div>

                            {analyticsAdvanced ? (
                                <>
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/70 p-5 dark:border-slate-800/70 dark:bg-slate-900/50">
                                            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                Payment modes
                                            </h3>
                                            {paymentLoading ? (
                                                <p className="mt-4 text-sm text-slate-500">
                                                    Loading payment modes…
                                                </p>
                                            ) : (
                                                <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                    {Object.entries(
                                                        paymentReport
                                                            ?.mode_breakdown ||
                                                            {}
                                                    ).map(
                                                        ([modeKey, values]) => (
                                                            <li
                                                                key={modeKey}
                                                                className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 dark:bg-slate-900/60"
                                                            >
                                                                <div>
                                                                    <p className="font-semibold capitalize">
                                                                        {
                                                                            modeKey
                                                                        }
                                                                    </p>
                                                                    <p className="text-xs text-slate-400">
                                                                        {values.count}{" "}
                                                                        payments
                                                                    </p>
                                                                </div>
                                                                <span className="text-sm font-semibold">
                                                                    {formatMoney(
                                                                        values.amount ||
                                                                            0
                                                                    )}
                                                                </span>
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            )}
                                        </div>

                                        <div className="rounded-[28px] border border-slate-100/80 bg-white/80 p-5 shadow-xl dark:border-slate-800/70 dark:bg-slate-900/70">
                                            <div className="flex flex-col gap-2">
                                                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                    Payment timeline
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Bucketed by {paymentFilters.group}
                                                </p>
                                            </div>
                                            {paymentLoading ? (
                                                <p className="mt-4 text-sm text-slate-500">
                                                    Loading timeline…
                                                </p>
                                            ) : (
                                                <div className="mt-4 overflow-x-auto">
                                                    <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                                        <thead className="text-left text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                            <tr>
                                                                <th className="py-3">
                                                                    Bucket
                                                                </th>
                                                                <th className="py-3">
                                                                    Payments
                                                                </th>
                                                                <th className="py-3 text-right">
                                                                    Received
                                                                </th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                            {paymentReport
                                                                ?.timeline
                                                                ?.length ? (
                                                                paymentReport.timeline.map(
                                                                    (row) => (
                                                                        <tr
                                                                            key={
                                                                                row.bucket
                                                                            }
                                                                        >
                                                                            <td className="py-3">
                                                                                {
                                                                                    row.bucket
                                                                                }
                                                                            </td>
                                                                            <td className="py-3">
                                                                                {
                                                                                    row.payment_count
                                                                                }
                                                                            </td>
                                                                            <td className="py-3 text-right font-semibold">
                                                                                {formatMoney(
                                                                                    row.total_received ||
                                                                                        0
                                                                                )}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )
                                                            ) : (
                                                                <tr>
                                                                    <td
                                                                        colSpan={
                                                                            3
                                                                        }
                                                                        className="py-6 text-center text-sm text-slate-500"
                                                                    >
                                                                        No payment
                                                                        timeline for the
                                                                        selected
                                                                        filters.
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/80 p-5 dark:border-slate-800/70 dark:bg-slate-900/70">
                                        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Recent payments
                                        </h3>
                                        {paymentLoading ? (
                                            <p className="mt-4 text-sm text-slate-500">
                                                Loading last payments…
                                            </p>
                                        ) : paymentReport?.recent_payments
                                              ?.length ? (
                                            <div className="mt-4 overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                                    <thead className="text-left text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                        <tr>
                                                            <th className="py-3">
                                                                Payment ID
                                                            </th>
                                                            <th className="py-3">
                                                                Appointment
                                                            </th>
                                                            <th className="py-3">
                                                                Mode
                                                            </th>
                                                            <th className="py-3">
                                                                Amount
                                                            </th>
                                                            <th className="py-3">
                                                                Date
                                                            </th>
                                                            <th className="py-3">
                                                                Reference
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                        {paymentReport.recent_payments.map(
                                                            (payment) => (
                                                                <tr
                                                                    key={
                                                                        payment.id
                                                                    }
                                                                >
                                                                    <td className="py-3 text-xs font-semibold">
                                                                        #
                                                                        {
                                                                            payment.id
                                                                        }
                                                                    </td>
                                                                    <td className="py-3 text-xs">
                                                                        {payment.appointment_id ||
                                                                            "-"}
                                                                    </td>
                                                                    <td className="py-3 capitalize">
                                                                        {
                                                                            payment.payment_mode
                                                                        }
                                                                    </td>
                                                                    <td className="py-3 font-semibold">
                                                                        {formatMoney(
                                                                            payment.payment_amount ||
                                                                                0
                                                                        )}
                                                                    </td>
                                                                    <td className="py-3 text-xs">
                                                                        {formatIsoDate(
                                                                            payment.payment_date,
                                                                            "hh:mm a, LLL dd, yyyy",
                                                                            false
                                                                        ) ||
                                                                            "-"}
                                                                    </td>
                                                                    <td className="py-3 text-xs">
                                                                        {payment.payment_ref_no ||
                                                                            "—"}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <p className="mt-4 text-sm text-slate-500">
                                                No payments recorded for the selected
                                                filters.
                                            </p>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-900/30 dark:text-amber-100">
                                    Advanced payment analytics are available on plans
                                    with advanced analytics.
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
