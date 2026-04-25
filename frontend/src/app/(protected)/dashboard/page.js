"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    now,
    formatMoney,
    displayDateTime,
    formatIsoDate,
    formatDate,
    startOfWeek,
    startOfMonth,
    startOfQuarter,
    startOfYear,
    endOfMonth,
    endOfQuarter,
    endOfYear,
    resolveStatusClass,
    capitaliseFirstLetter,
} from "@/utility/helper";
import AppointmentCalendar from "@/components/protected/dashboard/AppointmentCalendar";

const PRESET_RANGE_OPTIONS = [
    { label: "Today", value: "today" },
    { label: "This Week", value: "this_week" },
    { label: "Last Week", value: "last_week" },
    { label: "This Month", value: "this_month" },
    { label: "Last Month", value: "last_month" },
    { label: "This Quarter", value: "this_quarter" },
    { label: "Last Quarter", value: "last_quarter" },
    { label: "This Year", value: "this_year" },
    { label: "Last Year", value: "last_year" },
    { label: "Custom", value: "custom" },
];

const determineGroup = (fromDate, toDate) => {
    const diffDays = Math.max(
        1,
        Math.ceil((toDate - fromDate) / (1000 * 60 * 60 * 24)) + 1
    );
    if (diffDays <= 7) return "day";
    if (diffDays <= 60) return "day";
    if (diffDays <= 150) return "week";
    if (diffDays <= 400) return "month";
    return "quarter";
};

export const computeRangeFilters = (preset, customFrom, customTo) => {
    const current = now();

    let fromDate = current;
    let toDate = current;

    switch (preset) {
        case "today":
            break;

        case "this_week":
            fromDate = startOfWeek(current);
            break;

        case "last_week": {
            const lastWeekEnd = startOfWeek(current).minus({ days: 1 });
            toDate = lastWeekEnd;
            fromDate = startOfWeek(lastWeekEnd);
            break;
        }

        case "this_month":
            fromDate = startOfMonth(current);
            break;

        case "last_month": {
            const lastMonth = startOfMonth(current).minus({ months: 1 });
            fromDate = startOfMonth(lastMonth);
            toDate = endOfMonth(lastMonth);
            break;
        }

        case "this_quarter":
            fromDate = startOfQuarter(current);
            break;

        case "last_quarter": {
            const lastQuarter = startOfQuarter(current).minus({ quarters: 1 });
            fromDate = startOfQuarter(lastQuarter);
            toDate = endOfQuarter(lastQuarter);
            break;
        }

        case "this_year":
            fromDate = startOfYear(current);
            break;

        case "last_year": {
            const lastYear = current.minus({ years: 1 });
            fromDate = startOfYear(lastYear);
            toDate = endOfYear(lastYear);
            break;
        }

        case "custom":
            fromDate = customFrom ? DateTime.fromISO(customFrom) : current;
            toDate = customTo ? DateTime.fromISO(customTo) : current;
            break;

        default:
            break;
    }

    if (
        [
            "this_week",
            "this_month",
            "this_quarter",
            "this_year",
            "today",
        ].includes(preset)
    ) {
        if (toDate > current) toDate = current;
    }

    const from = formatDate(fromDate);
    const to = formatDate(toDate);

    return {
        from,
        to,
        group: determineGroup(fromDate, toDate),
    };
};

const buildQuery = (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value && value !== "all") qs.append(key, value);
    });
    return qs.toString();
};

const cardClass =
    "rounded-3xl border border-slate-100/80 bg-white/80 px-5 py-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/70";

const getAppointmentServiceLabel = (appointment) => {
    if (!appointment) return "Service";
    const services = Array.isArray(appointment.services)
        ? appointment.services
        : [];
    if (services.length > 0) {
        const first =
            services[0]?.name ||
            services[0]?.service_name ||
            services[0]?.name_snapshot ||
            "Service";
        if (services.length > 1) {
            return `${first} + ${services.length - 1} more`;
        }
        return first;
    }
    return (
        appointment.service_name ||
        appointment.service?.name ||
        appointment.primary_service ||
        "Service"
    );
};

export default function DashboardPage() {
    const { theme } = useTheme();

    const [rangePreset, setRangePreset] = useState("this_month");
    const [customRange, setCustomRange] = useState({ from: "", to: "" });
    const [customError, setCustomError] = useState("");
    const [reportFilters, setReportFilters] = useState(() =>
        computeRangeFilters("this_month")
    );
    const [appointmentReport, setAppointmentReport] = useState(null);
    const [paymentReport, setPaymentReport] = useState(null);
    const [upcomingAppointments, setUpcomingAppointments] = useState([]);
    const [pendingEnquiries, setPendingEnquiries] = useState([]);

    const [loadingReports, setLoadingReports] = useState(true);
    const [loadingLists, setLoadingLists] = useState(true);
    const [reportError, setReportError] = useState("");
    const [listError, setListError] = useState("");

    const fetchReports = useCallback(
        async (filters = reportFilters) => {
            try {
                setLoadingReports(true);
                setReportError("");
                const appointmentQuery = buildQuery(filters);
                const paymentQuery = buildQuery(filters);

                const [appointmentResp, paymentResp] = await Promise.all([
                    apiRequest(
                        `${API_ENDPOINTS.REPORT_APPOINTMENTS}?${appointmentQuery}`,
                        "GET"
                    ),
                    apiRequest(
                        `${API_ENDPOINTS.REPORT_PAYMENTS}?${paymentQuery}`,
                        "GET"
                    ),
                ]);

                setAppointmentReport(appointmentResp || null);
                setPaymentReport(paymentResp || null);
            } catch (err) {
                setReportError(err.message || "Failed to load report data");
                setAppointmentReport(null);
                setPaymentReport(null);
            } finally {
                setLoadingReports(false);
            }
        },
        [reportFilters]
    );

    const fetchLists = async () => {
        try {
            setLoadingLists(true);
            setListError("");

            const [appointmentsResp, enquiriesResp] = await Promise.all([
                apiRequest(
                    `${API_ENDPOINTS.APPOINTMENTS_BY_ARTIST}?status=upcoming&page=1`,
                    "GET"
                ),
                apiRequest(
                    `${API_ENDPOINTS.ENQUIRIES_BY_ARTIST}?page=1&status=pending`,
                    "GET"
                ),
            ]);

            const upcoming = Array.isArray(appointmentsResp?.data)
                ? appointmentsResp.data.slice(0, 5)
                : [];
            const enquiries = Array.isArray(enquiriesResp?.data)
                ? enquiriesResp.data.slice(0, 5)
                : [];

            setUpcomingAppointments(upcoming);
            setPendingEnquiries(enquiries);
        } catch (err) {
            setListError(err.message || "Failed to load recent activity");
            setUpcomingAppointments([]);
            setPendingEnquiries([]);
        } finally {
            setLoadingLists(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    useEffect(() => {
        fetchLists();
    }, []);

    const handlePresetChange = (value) => {
        setRangePreset(value);
        setCustomError("");
        if (value !== "custom") {
            setCustomRange({ from: "", to: "" });
            setReportFilters(computeRangeFilters(value));
        }
    };

    const handleCustomDateChange = (evt) => {
        const { name, value } = evt.target;
        setCustomRange((prev) => ({ ...prev, [name]: value }));
    };

    const applyCustomRange = () => {
        if (!customRange.from || !customRange.to) {
            setCustomError("Select both start and end dates");
            return;
        }
        if (customRange.from > customRange.to) {
            setCustomError("Start date must be before end date");
            return;
        }
        setCustomError("");
        setRangePreset("custom");
        setReportFilters(
            computeRangeFilters("custom", customRange.from, customRange.to)
        );
    };

    const metricCards = useMemo(() => {
        const appointmentOverview = appointmentReport?.overview || {};
        const paymentOverview = paymentReport?.overview || {};

        return [
            {
                label: "Revenue",
                value: formatMoney(appointmentOverview.total_revenue || 0),
                subtext: `${
                    appointmentOverview.total_appointments || 0
                } bookings`,
            },
            {
                label: "Payments captured",
                value: formatMoney(paymentOverview.total_received || 0),
                subtext: `${paymentOverview.payment_count || 0} receipts`,
            },
            {
                label: "Outstanding balance",
                value: formatMoney(appointmentOverview.total_outstanding || 0),
                subtext: "Awaiting settlement",
            },
            {
                label: "Average booking value",
                value: formatMoney(
                    appointmentOverview.average_booking_value || 0
                ),
                subtext: "Revenue ÷ appointment",
            },
        ];
    }, [appointmentReport, paymentReport]);

    const statusBreakdown = useMemo(() => {
        if (!appointmentReport?.status_breakdown) return [];
        return Object.entries(appointmentReport.status_breakdown).map(
            ([status, value]) => ({
                status,
                value,
            })
        );
    }, [appointmentReport]);

    const paymentModeBreakdown = useMemo(() => {
        if (!paymentReport?.mode_breakdown) return [];
        return Object.entries(paymentReport.mode_breakdown).map(
            ([mode, payload]) => ({
                mode,
                count: payload.count,
                amount: payload.amount,
            })
        );
    }, [paymentReport]);

    return (
        <div
            className={`${theme} min-h-screen bg-slate-50/80 px-4 py-10 dark:bg-slate-950`}
        >
            <div className="mx-auto max-w-6xl space-y-8">
                <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="mt-1 text-4xl font-black text-slate-900 dark:text-white">
                            Studio dashboard
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Review revenue, payments, upcoming work, and new
                            enquiries in a single glance.
                        </p>
                    </div>
                    <div className="rounded-[30px] border border-slate-200/70 bg-white/80 px-4 py-3 text-xs text-slate-500 shadow-inner dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
                        <p>Reporting window</p>
                        <p className="font-semibold text-slate-900 dark:text-white">
                            {displayDateTime(reportFilters.from)}
                            {" ~ "}
                            {displayDateTime(reportFilters.to)}
                        </p>
                    </div>
                </header>

                <section className="space-y-6 rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                Revenue snapshot
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Performance between{" "}
                                {displayDateTime(reportFilters.from)} and{" "}
                                {displayDateTime(reportFilters.to)}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchReports(reportFilters)}
                            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Refresh
                        </button>
                    </div>

                    <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/70 p-4 dark:border-slate-800/70 dark:bg-slate-900/50">
                        <div className="flex flex-wrap gap-2">
                            {PRESET_RANGE_OPTIONS.map((option) => {
                                const isActive = rangePreset === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() =>
                                            handlePresetChange(option.value)
                                        }
                                        className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                                            isActive
                                                ? "bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow-lg shadow-fuchsia-200 dark:shadow-fuchsia-900/40"
                                                : "border border-slate-200 text-slate-600 hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                        }`}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                        {rangePreset === "custom" && (
                            <div className="mt-4 grid gap-4 md:grid-cols-7">
                                <label className="md:col-span-3">
                                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        From
                                    </span>
                                    <input
                                        type="date"
                                        name="from"
                                        value={customRange.from}
                                        onChange={handleCustomDateChange}
                                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                    />
                                </label>
                                <label className="md:col-span-3">
                                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        To
                                    </span>
                                    <input
                                        type="date"
                                        name="to"
                                        value={customRange.to}
                                        onChange={handleCustomDateChange}
                                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner focus:border-fuchsia-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                    />
                                </label>
                                <div className="md:col-span-1 flex items-end">
                                    <button
                                        type="button"
                                        onClick={applyCustomRange}
                                        className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/40"
                                    >
                                        Apply
                                    </button>
                                </div>
                                {customError && (
                                    <p className="md:col-span-7 text-xs text-rose-600">
                                        {customError}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {reportError ? (
                        <p className="text-sm text-rose-600">{reportError}</p>
                    ) : (
                        <>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                                {loadingReports
                                    ? Array.from({ length: 4 }).map(
                                          (_, idx) => (
                                              <div
                                                  key={`metric-skeleton-${idx}`}
                                                  className={`${cardClass} animate-pulse`}
                                              >
                                                  <div className="h-4 w-1/2 rounded-full bg-slate-200 dark:bg-slate-700" />
                                                  <div className="mt-4 h-6 w-3/4 rounded-full bg-slate-200 dark:bg-slate-700" />
                                              </div>
                                          )
                                      )
                                    : metricCards.map((card) => (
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

                            <div className="grid gap-6 lg:grid-cols-3">
                                <div className="rounded-[28px] border border-slate-100/80 bg-slate-50/70 p-5 dark:border-slate-800/70 dark:bg-slate-900/50 lg:col-span-2">
                                    <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        Appointment status mix
                                    </h3>
                                    {loadingReports ? (
                                        <p className="mt-4 text-sm text-slate-500">
                                            Calculating status breakdown...
                                        </p>
                                    ) : statusBreakdown.length ? (
                                        <ul className="mt-4 grid gap-3 md:grid-cols-2">
                                            {statusBreakdown.map((entry) => (
                                                <li
                                                    key={entry.status}
                                                    className="rounded-2xl bg-white/80 px-4 py-3 text-sm text-slate-600 shadow-inner dark:bg-slate-900/60 dark:text-slate-200"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="capitalize">
                                                            {entry.status}
                                                        </span>
                                                        <span className="text-base font-semibold text-slate-900 dark:text-white">
                                                            {entry.value}
                                                        </span>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-4 text-sm text-slate-500">
                                            No appointment activity in this
                                            window.
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-[28px] border border-slate-100/80 bg-white/80 p-5 shadow-xl dark:border-slate-800/70 dark:bg-slate-900/70">
                                    <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        Payment mode split
                                    </h3>
                                    {loadingReports ? (
                                        <p className="mt-4 text-sm text-slate-500">
                                            Crunching payment data...
                                        </p>
                                    ) : paymentModeBreakdown.length ? (
                                        <ul className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                            {paymentModeBreakdown.map(
                                                (entry) => (
                                                    <li
                                                        key={entry.mode}
                                                        className="flex items-center justify-between rounded-2xl bg-slate-50/80 px-3 py-2 dark:bg-slate-900/60"
                                                    >
                                                        <div>
                                                            <p className="font-semibold capitalize text-slate-900 dark:text-white">
                                                                {entry.mode}
                                                            </p>
                                                            <p className="text-xs text-slate-400">
                                                                {entry.count}{" "}
                                                                payments
                                                            </p>
                                                        </div>
                                                        <span className="text-sm font-semibold">
                                                            {formatMoney(
                                                                entry.amount ||
                                                                    0
                                                            )}
                                                        </span>
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="mt-4 text-sm text-slate-500">
                                            No payments captured in this window.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </section>

                <AppointmentCalendar />

                <section className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-[32px] border border-slate-100/80 bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                                    Upcoming appointments
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Next few bookings in the pipeline.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={fetchLists}
                                className="text-xs font-semibold text-fuchsia-600 underline decoration-dotted decoration-fuchsia-300 dark:text-fuchsia-300"
                            >
                                Refresh
                            </button>
                        </div>
                        {listError ? (
                            <p className="mt-4 text-sm text-rose-600">
                                {listError}
                            </p>
                        ) : loadingLists ? (
                            <p className="mt-4 text-sm text-slate-500">
                                Loading appointments...
                            </p>
                        ) : upcomingAppointments.length ? (
                            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                                {upcomingAppointments.map((appt) => (
                                    <li key={appt.id} className="py-2">
                                        <div className="flex justify-between">
                                            <div>
                                                <p className="mt-2 text-sm font-bold text-slate-500 dark:text-slate-300">
                                                    {appt.start_at
                                                        ? formatIsoDate(
                                                              appt.start_at,
                                                              "h:mm a, LLL dd, yyyy",
                                                              false
                                                          )
                                                        : "TBD"}
                                                </p>
                                                <p className="text-sm text-slate-900 dark:text-white">
                                                    {getAppointmentServiceLabel(
                                                        appt
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                    {appt.client?.name ||
                                                        appt.client_name ||
                                                        "Unnamed"}
                                                </p>
                                                <p className="text-right">
                                                    <span
                                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${resolveStatusClass(
                                                            appt.status
                                                        )}`}
                                                    >
                                                        {capitaliseFirstLetter(
                                                            appt.status
                                                        )}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-4 text-sm text-slate-500">
                                You have no upcoming appointments.
                            </p>
                        )}
                    </div>

                    <div className="rounded-[32px] border border-slate-100/80 bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5">
                        <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                            Pending enquiries
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Leads awaiting a follow-up.
                        </p>
                        {listError ? (
                            <p className="mt-4 text-sm text-rose-600">
                                {listError}
                            </p>
                        ) : loadingLists ? (
                            <p className="mt-4 text-sm text-slate-500">
                                Fetching enquiries...
                            </p>
                        ) : pendingEnquiries.length ? (
                            <ul className="mt-4 space-y-3">
                                {pendingEnquiries.map((enquiry) => (
                                    <li
                                        key={enquiry.id}
                                        className="rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-3 text-sm shadow-sm dark:border-slate-800/70 dark:bg-slate-900/80"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                    {enquiry.name ||
                                                        "Unnamed prospect"}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {enquiry.email ||
                                                        enquiry.phone ||
                                                        "No contact"}
                                                </p>
                                            </div>
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-100">
                                                Pending
                                            </span>
                                        </div>
                                        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            Desired slot
                                        </p>
                                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                                            {enquiry.desired_at
                                                ? formatIsoDate(
                                                      enquiry.desired_at,
                                                      "h:mm a, LLL dd, yyyy",
                                                      true
                                                  )
                                                : "Not provided"}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {enquiry.service?.name ||
                                                enquiry.service_name ||
                                                "No service tagged"}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-4 text-sm text-slate-500">
                                Great news — no pending enquiries.
                            </p>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
