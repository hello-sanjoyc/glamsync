"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
    Calendar,
    Mail,
    Phone,
    MapPin,
    ArrowLeft,
    CalendarPlus,
    Sparkles,
    DollarSign,
    Clock4,
    UserRound,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatIsoDate, capitaliseFirstLetter } from "@/utility/helper.js";
import CalendarAppointmentView from "@/components/protected/clients/CalendarAppointmentView.jsx";
import MonthCalendar from "@/components/protected/clients/MonthCalendar.jsx";
import Image from "next/image";

export default function ClientDetailsPage() {
    const { theme } = useTheme();
    const { id } = useParams();
    const router = useRouter();

    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [appointments, setAppointments] = useState([]);
    const [apptIndex, setApptIndex] = useState(0);
    const [calMonth, setCalMonth] = useState(() => {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });

    useEffect(() => {
        const fetchClient = async () => {
            if (!id) return;
            try {
                setLoading(true);
                const resp = await apiRequest(
                    `${API_ENDPOINTS.CLIENT_VIEW}/${id}`,
                    "GET"
                );
                const data = resp?.data || resp; // support either shape
                setClient(data || null);
            } catch (err) {
                console.error("Failed to fetch client:", err.message);
                setError(
                    "Unable to load client details. Please try again later."
                );
            } finally {
                setLoading(false);
            }
        };
        fetchClient();
    }, [id]);

    // Fetch appointments for visible month
    useEffect(() => {
        const fetchAppointments = async () => {
            if (!id) return;
            try {
                const y = calMonth.getFullYear();
                const m = String(calMonth.getMonth() + 1).padStart(2, "0");
                const endpoint = `${API_ENDPOINTS.CLIENT_APPOINTMENTS}/${id}?month=${y}-${m}`;
                const resp = await apiRequest(endpoint, "GET");
                const list = resp?.data || resp || [];
                setAppointments(Array.isArray(list) ? list : []);
            } catch (err) {
                // keep silent and show empty state
                setAppointments([]);
            }
        };
        fetchAppointments();
    }, [id, calMonth]);

    // Reset carousel index when list changes
    useEffect(() => {
        setApptIndex(0);
    }, [appointments]);

    const setAppointmentClient = (clientId) => {
        try {
            if (typeof window !== "undefined") {
                localStorage.setItem("appointmentClientId", String(clientId));
            }
        } catch (_) {}
        router.push("/appointments/new");
    };

    const hasApptOn = (dateObj) => {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, "0");
        const d = String(dateObj.getDate()).padStart(2, "0");
        const key = `${y}-${m}-${d}`;
        return appointments.some((a) => {
            const dt =
                a?.start_at ||
                a?.date ||
                a?.scheduled_at ||
                a?.start_time ||
                a?.created_at;
            if (!dt) return false;
            const ap = new Date(dt);
            if (isNaN(ap)) return false;
            const ay = ap.getFullYear();
            const am = String(ap.getMonth() + 1).padStart(2, "0");
            const ad = String(ap.getDate()).padStart(2, "0");
            return `${ay}-${am}-${ad}` === key;
        });
    };

    const monthLabel = (dateObj) =>
        dateObj
            .toLocaleDateString(undefined, { month: "long", year: "numeric" })
            .toUpperCase();

    const buildCalendarGrid = (dateObj) => {
        const year = dateObj.getFullYear();
        const month = dateObj.getMonth();
        const firstOfMonth = new Date(year, month, 1);
        const startDay = firstOfMonth.getDay(); // 0=Sun
        const gridStart = new Date(year, month, 1 - startDay);

        const days = [];
        for (let i = 0; i < 42; i++) {
            const d = new Date(gridStart);
            d.setDate(gridStart.getDate() + i);
            days.push(d);
        }
        return days;
    };

    const fullName = client?.name || client?.client_name || "";
    const email = client?.email || client?.client_email || "";
    const phone = client?.phone || client?.client_phone || "";
    const dob =
        client?.dob ||
        client?.date_of_birth ||
        client?.client_date_of_birth ||
        "";
    const gender = client?.gender || client?.client_gender || "";
    const address = client?.address || client?.client_address || "";
    const city = client?.city || client?.client_city || "";
    const state = client?.state || client?.client_state || "";
    const postal_code = client?.postal_code || "";
    const country = client?.country || client?.client_country || "";
    const profile = client?.profile || client?.avatar || "/avatar.png";
    const createdAt = client?.created_at || client?.createdAt || "";
    const statusText = client?.status || "Active";

    return (
        <div className={theme}>
            <div className="relative min-h-screen bg-slate-50/80 px-4 py-8 dark:bg-slate-950">
                <div className="pointer-events-none absolute inset-0 -z-10">
                    <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-r from-fuchsia-200/60 via-white to-indigo-200/60 blur-3xl dark:from-fuchsia-900/30 dark:via-slate-950 dark:to-indigo-900/30" />
                </div>
                <div className="mx-auto max-w-6xl space-y-8">
                    <header className="rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Client profile
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    {fullName || "Client overview"}
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Detailed activity, billing health, and
                                    upcoming sessions.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <Link
                                    href="/clients"
                                    className="inline-flex items-center gap-2 rounded-full border border-fuchsia-200/70 px-6 py-2 text-sm font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500/50 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back to clients
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setAppointmentClient(id)}
                                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                >
                                    <CalendarPlus className="h-4 w-4" />
                                    New appointment
                                </button>
                            </div>
                        </div>
                        {error && (
                            <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                                {error}
                            </p>
                        )}
                    </header>

                    <section className="grid gap-6 md:grid-cols-3">
                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            {loading ? (
                                <div className="text-center text-sm text-slate-500 dark:text-slate-400">
                                    Loading profile...
                                </div>
                            ) : (
                                <>
                                    <div className="flex flex-col items-center text-center">
                                        <div className="relative">
                                            <div className="absolute inset-0 -z-10 h-48 w-48 rounded-full bg-gradient-to-br from-pink-200 to-orange-200 blur-2xl opacity-60" />
                                            <Image
                                                src={profile}
                                                alt={fullName}
                                                width={256}
                                                height={256}
                                                className="h-48 w-48 rounded-full border-4 border-white object-cover shadow-lg"
                                            />
                                        </div>
                                        <h2 className="mt-4 text-2xl font-semibold text-slate-900 dark:text-white">
                                            {fullName || "Unnamed client"}
                                        </h2>
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                            {statusText}
                                        </p>
                                    </div>
                                    <div className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                        <div className="flex items-center gap-2 px-3 py-2 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                                            <Mail className="h-4 w-4" />
                                            <span>
                                                {email || "Email not provided"}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 px-3 py-2 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                                            <Phone className="h-4 w-4" />
                                            <span>
                                                {phone || "Phone not provided"}
                                            </span>
                                        </div>
                                        <div className="flex items-start gap-2 px-3 py-2 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                                            <MapPin className="mt-1 h-4 w-4" />
                                            <span>
                                                {address || ""}
                                                {city ? `, ${city}` : ""}
                                                {state ? `, ${state}` : ""}
                                                {postal_code
                                                    ? `, ${postal_code}`
                                                    : ""}
                                                {country ? `, ${country}` : ""}
                                            </span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="col-span-2 grid gap-6">
                            <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Snapshot
                                </p>
                                <div className="mt-4 grid gap-4 md:grid-cols-3">
                                    {[
                                        {
                                            label: "Upcoming",
                                            value:
                                                client?.total_upcoming_appointment_count ??
                                                0,
                                            icon: Clock4,
                                        },
                                        {
                                            label: "Payment received",
                                            value:
                                                client?.total_payment_received ??
                                                0,
                                            icon: DollarSign,
                                        },
                                        {
                                            label: "Payment pending",
                                            value:
                                                client?.total_payment_pending ??
                                                0,
                                            icon: Sparkles,
                                        },
                                    ].map((metric) => (
                                        <div
                                            key={metric.label}
                                            className="rounded-[24px] border border-slate-100/80 bg-white/70 px-4 py-5 text-center shadow-inner dark:border-slate-800/70 dark:bg-slate-900/60"
                                        >
                                            <metric.icon className="mx-auto h-5 w-5 text-fuchsia-500" />
                                            <p className="mt-3 text-3xl font-semibold text-slate-900 dark:text-white">
                                                {metric.value}
                                            </p>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                {metric.label}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Identity
                                </p>
                                {loading ? (
                                    <div className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                                        Loading details...
                                    </div>
                                ) : (
                                    <div className="mt-4 grid gap-4 sm:grid-cols-4 text-sm text-slate-700 dark:text-slate-200">
                                        <div className="sm:col-span-2 bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/60">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                Full name
                                            </p>
                                            <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                                                {fullName || "—"}
                                            </p>
                                        </div>

                                        <div className="bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/60">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                Date of birth
                                            </p>
                                            <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                                                {dob
                                                    ? formatIsoDate(
                                                          dob,
                                                          "dd-MMM-yyyy",
                                                          false
                                                      )
                                                    : "—"}
                                            </p>
                                        </div>

                                        <div className="bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/60">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                Gender
                                            </p>
                                            <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                                                {gender || "—"}
                                            </p>
                                        </div>

                                        <div className="sm:col-span-4 bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/60">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                                Address
                                            </p>
                                            <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                                                {address || ""}
                                                {city ? `, ${city}` : ""}
                                                {state ? `, ${state}` : ""}
                                                {postal_code
                                                    ? `, ${postal_code}`
                                                    : ""}
                                                {country ? `, ${country}` : ""}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="grid gap-6 lg:grid-cols-2">
                        <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <MonthCalendar
                                monthDate={calMonth}
                                onPrevMonth={() =>
                                    setCalMonth(
                                        new Date(
                                            calMonth.getFullYear(),
                                            calMonth.getMonth() - 1,
                                            1
                                        )
                                    )
                                }
                                onNextMonth={() =>
                                    setCalMonth(
                                        new Date(
                                            calMonth.getFullYear(),
                                            calMonth.getMonth() + 1,
                                            1
                                        )
                                    )
                                }
                                appointments={appointments}
                            />
                        </div>
                        <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <CalendarAppointmentView
                                monthDate={calMonth}
                                appointments={appointments}
                                apptIndex={apptIndex}
                                setApptIndex={setApptIndex}
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
