"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatMoney, displayDateTime } from "@/utility/helper";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const truncateDate = (date) => {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
};

const formatDateKey = (value) => {
    if (typeof value === "string") return value.slice(0, 10);
    const date = truncateDate(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const buildQuery = (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            qs.append(key, value);
        }
    });
    return qs.toString();
};

const generateCalendar = (year, month) => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday-start
    const weeks = [];
    let currentDay = 1 - startOffset;

    while (currentDay <= daysInMonth) {
        const week = [];
        for (let i = 0; i < 7; i += 1) {
            if (currentDay < 1 || currentDay > daysInMonth) {
                week.push(null);
            } else {
                week.push(currentDay);
            }
            currentDay += 1;
        }
        weeks.push(week);
    }

    return weeks;
};

export default function AppointmentCalendar() {
    const [monthRef, setMonthRef] = useState(() => truncateDate(new Date()));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [counts, setCounts] = useState({});
    const [appointmentsByDate, setAppointmentsByDate] = useState({});
    const [selectedDate, setSelectedDate] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const year = monthRef.getFullYear();
    const month = monthRef.getMonth();

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                setLoading(true);
                setError("");
                const start = new Date(year, month, 1);
                const end = new Date(year, month + 1, 0);
                const query = buildQuery({
                    from: formatDateKey(start),
                    to: formatDateKey(end),
                    limit: 500,
                });
                const response = await apiRequest(
                    `${API_ENDPOINTS.APPOINTMENTS_BY_ARTIST}?${query}`,
                    "GET"
                );
                const dataArray = Array.isArray(response?.data)
                    ? response.data
                    : [];
                const dateCounts = {};
                const dateAppointments = {};
                dataArray.forEach((appointment) => {
                    if (appointment?.start_at) {
                        const key = appointment.start_at.slice(0, 10);
                        dateCounts[key] = (dateCounts[key] || 0) + 1;
                        dateAppointments[key] = dateAppointments[key] || [];
                        dateAppointments[key].push(appointment);
                    }
                });
                setCounts(dateCounts);
                setAppointmentsByDate(dateAppointments);
            } catch (err) {
                setError(err.message || "Unable to load calendar");
                setCounts({});
                setAppointmentsByDate({});
            } finally {
                setLoading(false);
            }
        };

        fetchAppointments();
    }, [year, month]);

    const weeks = useMemo(() => generateCalendar(year, month), [year, month]);

    const monthLabel = monthRef.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
    });

    const todayKey = formatDateKey(new Date());

    const handleNavigate = (direction) => {
        setMonthRef((prev) => {
            const next = new Date(prev);
            next.setMonth(next.getMonth() + direction);
            return truncateDate(next);
        });
    };

    const handleDayClick = (key) => {
        if (!appointmentsByDate[key]?.length) return;
        setSelectedDate(key);
        setShowModal(true);
    };

    const closeModal = () => {
        setSelectedDate(null);
        setShowModal(false);
    };

    const selectedAppointments = selectedDate
        ? appointmentsByDate[selectedDate] || []
        : [];

    return (
        <div className="rounded-[32px] border border-slate-100/80 bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                        Appointment calendar
                    </p>
                    <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                        {monthLabel}
                    </h3>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleNavigate(-1)}
                        className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        aria-label="Previous month"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleNavigate(1)}
                        className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        aria-label="Next month"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {error ? (
                <p className="mt-4 text-sm text-rose-600">{error}</p>
            ) : (
                <div className="mt-6">
                    <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                        {WEEKDAYS.map((day) => (
                            <div key={day}>{day}</div>
                        ))}
                    </div>
                    <div className="mt-3 grid grid-cols-7 gap-2 text-sm">
                        {weeks.map((week, weekIndex) =>
                            week.map((day, dayIndex) => {
                                if (!day) {
                                    return (
                                        <div
                                            key={`blank-${weekIndex}-${dayIndex}`}
                                            className="rounded-2xl border border-dashed border-slate-200/60 p-3 dark:border-slate-800/60"
                                        />
                                    );
                                }
                                const key = formatDateKey(
                                    new Date(year, month, day)
                                );
                                const count = counts[key] || 0;
                                const isToday = key === todayKey;
                                const clickable = count > 0;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => handleDayClick(key)}
                                        disabled={!clickable}
                                        className={`rounded-2xl border p-3 text-left transition ${
                                            clickable
                                                ? "cursor-pointer hover:border-fuchsia-300"
                                                : "cursor-default opacity-70"
                                        } ${
                                            isToday
                                                ? "border-fuchsia-400 bg-fuchsia-50/60 dark:border-fuchsia-500/70 dark:bg-fuchsia-900/20"
                                                : "border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-200">
                                            <span>{day}</span>
                                            {isToday && (
                                                <span className="text-[10px] uppercase tracking-[0.3em] text-fuchsia-500">
                                                    Today
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-2 text-center text-lg font-bold text-slate-900 dark:text-white">
                                            {count}
                                        </div>
                                        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                                            {count === 1
                                                ? "booking"
                                                : "bookings"}
                                        </p>
                                    </button>
                                );
                            })
                        )}
                    </div>
                    {loading && (
                        <p className="mt-4 text-center text-xs text-slate-500">
                            Updating calendar...
                        </p>
                    )}
                </div>
            )}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                    <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Booking details
                                </p>
                                <h4 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    {displayDateTime(
                                        selectedDate,
                                        "LLL dd, yyyy"
                                    )}
                                </h4>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-6 space-y-4">
                            {selectedAppointments.map((appt) => {
                                const services = Array.isArray(appt.services)
                                    ? appt.services
                                    : [];
                                const addons = Array.isArray(appt.addons)
                                    ? appt.addons
                                    : [];
                                const serviceLines = services.length
                                    ? services.map(
                                          (svc) =>
                                              svc.name_snapshot ||
                                              svc.name ||
                                              svc.service_name ||
                                              "Service"
                                      )
                                    : [
                                          appt.service_name ||
                                              appt.primary_service ||
                                              "Service",
                                      ];
                                const addonLines = addons.map(
                                    (addon) =>
                                        addon.name_snapshot ||
                                        addon.name ||
                                        addon.addon_name ||
                                        "Addon"
                                );
                                const locationParts = [
                                    appt.address,
                                    appt.city,
                                    appt.state,
                                    appt.postal_code,
                                    appt.country,
                                ].filter(Boolean);
                                const locationText =
                                    locationParts.join(", ") ||
                                    "No venue specified";
                                const startTime = displayDateTime(
                                    appt.start_at,
                                    "h:mm a"
                                );
                                const endTime = appt.end_at
                                    ? displayDateTime(appt.end_at, "h:mm a")
                                    : null;

                                return (
                                    <div
                                        key={appt.id}
                                        className="rounded-3xl border border-slate-100/80 bg-white/90 p-5 shadow-lg ring-1 ring-black/5 dark:border-slate-800/70 dark:bg-slate-900/70 dark:ring-white/5"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                    {displayDateTime(
                                                        appt.start_at,
                                                        "LLL dd, yyyy"
                                                    )}
                                                </p>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {startTime}
                                                    {endTime
                                                        ? ` - ${endTime}`
                                                        : ""}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <span className="inline-flex items-center rounded-full border border-emerald-200 px-3 py-1 text-xs font-semibold capitalize text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-200">
                                                    {appt.status}
                                                </span>
                                                <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                                    {formatMoney(
                                                        appt.total || 0
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-4">
                                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                Services
                                            </p>
                                            <ul className="mt-2 list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">
                                                {serviceLines.map(
                                                    (line, idx) => (
                                                        <li
                                                            key={`${appt.id}-service-${idx}`}
                                                        >
                                                            {line}
                                                        </li>
                                                    )
                                                )}
                                            </ul>
                                            {addonLines.length > 0 && (
                                                <>
                                                    <p className="mt-4 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                                        Addons
                                                    </p>
                                                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">
                                                        {addonLines.map(
                                                            (line, idx) => (
                                                                <li
                                                                    key={`${appt.id}-addon-${idx}`}
                                                                >
                                                                    {line}
                                                                </li>
                                                            )
                                                        )}
                                                    </ul>
                                                </>
                                            )}
                                        </div>
                                        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                                            <MapPin className="h-4 w-4 text-fuchsia-500" />
                                            <span>{locationText}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
