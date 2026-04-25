"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Select from "react-select";
import { ArrowLeft, Plus, Trash } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatIsoDate } from "@/utility/helper.js";
// MonthCalendar removed along with month appointments view
import {
    showError,
    showSuccess,
} from "@/components/protected/common/AxToastMessage.jsx";

export default function NewAppointmentPage() {
    const { theme } = useTheme();
    const router = useRouter();

    const [clientId, setClientId] = useState(null);
    const [client, setClient] = useState(null);
    // Removed month appointments state
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // form state
    const [services, setServices] = useState([
        { id: null, name: "", price: 0 },
    ]);
    const [addons, setAddons] = useState([]);
    const [serviceOptions, setServiceOptions] = useState([]);
    const [addonOptions, setAddonOptions] = useState([]);
    const [newServiceOpen, setNewServiceOpen] = useState(false);
    const [targetServiceIndex, setTargetServiceIndex] = useState(null);
    const [newService, setNewService] = useState({
        name: "",
        description: "",
        base_price: "",
        duration_mins: "",
        active: 1,
    });
    const [newServiceErrors, setNewServiceErrors] = useState({});
    const [newAddonOpen, setNewAddonOpen] = useState(false);
    const [targetAddonIndex, setTargetAddonIndex] = useState(null);
    const [newAddon, setNewAddon] = useState({
        name: "",
        base_price: "",
        duration_mins: "",
        active: 1,
    });
    const [newAddonErrors, setNewAddonErrors] = useState({});
    const [date, setDate] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [notes, setNotes] = useState("");
    const [formErrors, setFormErrors] = useState({});
    // Service Location fields (defaults from client; editable)
    const [svcAddress, setSvcAddress] = useState("");
    const [svcCity, setSvcCity] = useState("");
    const [svcState, setSvcState] = useState("");
    const [svcPincode, setSvcPincode] = useState("");

    // Removed calendar month state

    // Helper: add minutes to an HH:mm string (24h) and return HH:mm
    const addMinutesToTime = (hhmm, mins) => {
        if (!hhmm || typeof hhmm !== "string") return "";
        const [hh, mm] = hhmm.split(":").map((v) => Number(v));
        if (Number.isNaN(hh) || Number.isNaN(mm)) return "";
        const total = hh * 60 + mm + Number(mins || 0);
        const day = 24 * 60;
        const wrapped = ((total % day) + day) % day;
        const nh = Math.floor(wrapped / 60);
        const nm = wrapped % 60;
        return String(nh).padStart(2, "0") + ":" + String(nm).padStart(2, "0");
    };

    // read client id from localStorage
    useEffect(() => {
        if (typeof window === "undefined") return;
        const id = localStorage.getItem("appointmentClientId");
        if (id) setClientId(id);
    }, []);

    // fetch client and prefill
    useEffect(() => {
        const fetchClient = async () => {
            if (!clientId) return;
            try {
                setLoading(true);
                const resp = await apiRequest(
                    `${API_ENDPOINTS.CLIENT_VIEW}/${clientId}`,
                    "GET"
                );
                const c = resp?.data || resp || null;
                setClient(c);
                // Prefill service location if empty
                try {
                    const addr =
                        c?.address ||
                        c?.client_address ||
                        c?.address_line1 ||
                        "";
                    const city = c?.city || c?.client_city || "";
                    const state = c?.state || c?.client_state || "";
                    const pin = c?.postal_code || c?.pincode || c?.zip || "";
                    setSvcAddress((prev) => prev || addr);
                    setSvcCity((prev) => prev || city);
                    setSvcState((prev) => prev || state);
                    setSvcPincode((prev) => prev || String(pin || ""));
                } catch (_) {}
            } catch (e) {
                setError(e.message || "Failed to load client");
            } finally {
                setLoading(false);
            }
        };
        fetchClient();
    }, [clientId]);

    // Removed month appointments fetch/useEffect

    // fetch service/addon catalogs
    useEffect(() => {
        const load = async () => {
            try {
                const svc = await apiRequest(
                    API_ENDPOINTS.SERVICES_BY_ARTIST,
                    "GET"
                );
                const svcList = (svc?.data || svc || []).map((s) => ({
                    value: s.id || s.service_id,
                    label: s.name || s.service_name,
                    price: Number(
                        s.base_price ??
                            s.price ??
                            s.price_snapshot ??
                            s.rate ??
                            s.amount ??
                            0
                    ),
                    duration_mins: Number(s.duration_mins ?? s.duration ?? 0),
                    description_text: s.description || s.details || "",
                }));
                setServiceOptions(svcList);
            } catch (_) {
                setServiceOptions([]);
            }

            try {
                const add = await apiRequest(
                    API_ENDPOINTS.ADDONS_BY_ARTIST,
                    "GET"
                );
                const addList = (add?.data || add || []).map((a) => ({
                    value: a.id || a.addon_id,
                    label: a.name || a.addon_name,
                    price: Number(
                        a.base_price ??
                            a.price_snapshot ??
                            a.rate ??
                            a.amount ??
                            0
                    ),
                    duration_mins: Number(a.duration_mins ?? a.duration ?? 0),
                }));
                setAddonOptions(addList);
            } catch (_) {
                setAddonOptions([]);
            }
        };
        load();
    }, []);

    // If only one option is available, auto-select it for empty rows so price reflects immediately
    useEffect(() => {
        if (serviceOptions.length === 1) {
            const opt = serviceOptions[0];
            setServices((prev) =>
                prev.map((s) =>
                    s.id || s.name
                        ? s
                        : {
                              id: opt.value,
                              name: opt.label,
                              price: opt.price,
                              duration_mins: opt.duration_mins || 0,
                              description_text: opt.description_text || "",
                          }
                )
            );
        }
    }, [serviceOptions]);

    // If options refreshed, sync prices for already-selected rows
    useEffect(() => {
        if (!serviceOptions.length) return;
        setServices((prev) =>
            prev.map((s) => {
                if (!s.id) return s;
                const opt = serviceOptions.find((o) => o.value === s.id);
                return opt
                    ? {
                          ...s,
                          name: s.name || opt.label,
                          price: opt.price,
                          duration_mins: opt.duration_mins || 0,
                          description_text:
                              opt.description_text || s.description_text,
                      }
                    : s;
            })
        );
    }, [serviceOptions]);

    // Total duration from selected services + addons (in minutes)
    const totalDurationMins = useMemo(() => {
        const svc = services.reduce(
            (s, r) => s + Number(r.duration_mins || 0),
            0
        );
        const add = addons.reduce(
            (s, r) => s + Number(r.duration_mins || 0),
            0
        );
        return svc + add;
    }, [services, addons]);

    // Auto-calc end time whenever start time or durations change
    useEffect(() => {
        if (!startTime) return;
        const end = addMinutesToTime(startTime, totalDurationMins);
        setEndTime(end || "");
    }, [startTime, totalDurationMins]);

    useEffect(() => {
        if (addonOptions.length === 1) {
            const opt = addonOptions[0];
            setAddons((prev) =>
                prev.map((a) =>
                    a.id || a.name
                        ? a
                        : {
                              id: opt.value,
                              name: opt.label,
                              price: opt.price,
                              duration_mins: opt.duration_mins || 0,
                          }
                )
            );
        }
    }, [addonOptions]);

    useEffect(() => {
        if (!addonOptions.length) return;
        setAddons((prev) =>
            prev.map((a) => {
                if (!a.id) return a;
                const opt = addonOptions.find((o) => o.value === a.id);
                return opt
                    ? {
                          ...a,
                          name: a.name || opt.label,
                          price: opt.price,
                          duration_mins:
                              opt.duration_mins || a.duration_mins || 0,
                      }
                    : a;
            })
        );
    }, [addonOptions]);

    const totalCost = useMemo(() => {
        const sumServices = services.reduce(
            (s, r) => s + Number(r.price || 0),
            0
        );
        const sumAddons = addons.reduce((s, r) => s + Number(r.price || 0), 0);
        return sumServices + sumAddons;
    }, [services, addons]);

    const selectedServicesCount = services.filter(
        (s) => s.id || (s.name && String(s.name).trim().length > 0)
    ).length;
    const selectedAddonsCount = addons.filter(
        (a) => a.id || (a.name && String(a.name).trim().length > 0)
    ).length;

    const serviceOptionsWithAdd = useMemo(() => {
        return [
            ...serviceOptions,
            { value: "__add_new__", label: "Add New Service" },
        ];
    }, [serviceOptions]);

    const addonOptionsWithAdd = useMemo(() => {
        return [
            ...addonOptions,
            { value: "__add_new_addon__", label: "Add New Addon" },
        ];
    }, [addonOptions]);

    const sharedInputClasses =
        "mt-2 w-full rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm text-slate-700 transition focus:border-fuchsia-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-200 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100";
    const sharedTextareaClasses = `${sharedInputClasses} min-h-28`;
    const selectStyles = {
        control: (base, state) => ({
            ...base,
            minHeight: "48px",
            borderRadius: "18px",
            borderColor: state.isFocused ? "#F0ABFC" : "#E2E8F0",
            boxShadow: state.isFocused
                ? "0 0 0 2px rgba(217,70,239,0.2)"
                : "none",
            backgroundColor: "transparent",
            "&:hover": { borderColor: "#F0ABFC" },
        }),
        valueContainer: (base) => ({ ...base, padding: "0 16px" }),
        dropdownIndicator: (base) => ({ ...base, padding: "0 12px" }),
        indicatorSeparator: () => ({ display: "none" }),
        menu: (base) => ({ ...base, borderRadius: 16, overflow: "hidden" }),
    };

    // Removed calendar date click handler

    const addService = () =>
        setServices((p) => [
            ...p,
            {
                id: null,
                name: "",
                price: 0,
                duration_mins: 0,
                description_text: "",
            },
        ]);
    const removeService = (idx) =>
        setServices((p) => (p.length <= 1 ? p : p.filter((_, i) => i !== idx)));
    const updateService = (idx, patch) =>
        setServices((p) =>
            p.map((s, i) => (i === idx ? { ...s, ...patch } : s))
        );

    const addAddon = () =>
        setAddons((p) => [
            ...p,
            { id: null, name: "", price: 0, duration_mins: 0 },
        ]);
    const removeAddon = (idx) =>
        setAddons((p) => p.filter((_, i) => i !== idx));
    const updateAddon = (idx, patch) =>
        setAddons((p) => p.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

    const validate = () => {
        const errs = {};
        if (!clientId) errs.client = "Client not selected";
        if (!date) errs.date = "Appointment date is required";
        if (!startTime) errs.startTime = "Start time is required";
        if (!endTime) errs.endTime = "End time is required";
        if (
            totalDurationMins > 0 &&
            startTime &&
            endTime &&
            startTime >= endTime
        )
            errs.endTime = "End time must be after start time";
        const atLeastOne = [...services, ...addons].some(
            (r) => r.id || (r.name && String(r.name).trim().length > 0)
        );
        if (!atLeastOne) errs.items = "Add at least one service or addon";
        const invalidPrice = [...services, ...addons].some(
            (r) => (r.id || r.name) && !(Number(r.price) >= 0)
        );
        if (invalidPrice) errs.items = "Enter valid price values";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) {
            showError("Please fix validation errors");
            return;
        }
        try {
            setLoading(true);
            setError("");
            const payload = {
                client_id: Number(clientId),
                services: services
                    .filter((s) => s.id || s.name)
                    .map((s) => ({
                        service_id: s.id,
                        name: s.name,
                        price: Number(s.price || 0),
                        duration_mins: Number(s.duration_mins || 0),
                    })),
                addons: addons
                    .filter((a) => a.id || a.name)
                    .map((a) => ({
                        addon_id: a.id,
                        name: a.name,
                        price: Number(a.price || 0),
                        duration_mins: Number(a.duration_mins || 0),
                    })),
                date,
                start_at: `${date}T${startTime}:00`,
                end_at: `${date}T${endTime}:00`,
                address_line: svcAddress || "",
                city: svcCity || "",
                state: svcState || "",
                postal_code: svcPincode || "",
                notes: notes || "",
                total: totalCost,
            };
            const appointment = await apiRequest(
                API_ENDPOINTS.APPOINTMENTS_BY_ARTIST,
                "POST",
                payload
            );
            showSuccess(appointment?.message);
            setTimeout(() =>
                router.push(`/appointments/${appointment.data.id}`)
            );
        } catch (e) {
            showError(e.message || "Failed to create appointment", {
                autoClose: 4000,
            });
        } finally {
            setLoading(false);
        }
    };

    const clientName = client?.name || client?.client_name || "-";
    const clientEmail = client?.email || client?.client_email || "-";
    const clientPhone = client?.phone || client?.client_phone || "-";
    const clientCountry = client?.country || client?.client_country || "-";
    const dob =
        client?.dob ||
        client?.date_of_birth ||
        client?.client_date_of_birth ||
        "";
    const clientAddress = [
        client?.address || client?.client_address,
        client?.city || client?.client_city,
        client?.state || client?.client_state,
    ]
        .filter(Boolean)
        .join(", ");

    const clientGender = client?.gender || client?.client_gender || "-";
    const clientInfoMeta = [
        { label: "Email", value: clientEmail },
        { label: "Phone", value: clientPhone },
        {
            label: "Address",
            value: clientAddress
                ? `${clientAddress}${clientCountry ? `, ${clientCountry}` : ""}`
                : "—",
        },
        { label: "Gender", value: clientGender },
    ];
    const summaryCards = [
        {
            label: "Total cost",
            value: `Rs ${totalCost.toFixed(2)}`,
            subtext: "Services + addons",
        },
        {
            label: "Duration",
            value: totalDurationMins ? `${totalDurationMins} mins` : "—",
            subtext: "Auto-calculated",
        },
        {
            label: "Items selected",
            value: `${selectedServicesCount} / ${selectedAddonsCount}`,
            subtext: "Services / addons",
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
                                    Appointment builder
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    New appointment
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Pair curated services with precise
                                    scheduling in a single view.
                                </p>
                            </div>
                            <Link
                                href="/clients"
                                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                View all clients
                            </Link>
                        </div>
                    </header>

                    {error && (
                        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                            {error}
                        </p>
                    )}

                    <section className="grid gap-6 md:grid-cols-2">
                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Client
                            </p>
                            <h2 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
                                {clientName}
                            </h2>
                            <div className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                {clientInfoMeta.map((item) => (
                                    <div
                                        key={item.label}
                                        className="bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/60"
                                    >
                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            {item.label}
                                        </p>
                                        <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                                            {item.value || "—"}
                                        </p>
                                    </div>
                                ))}
                            </div>
                            {formErrors.client && (
                                <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                                    {formErrors.client}
                                </p>
                            )}
                        </div>

                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Service location
                            </p>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Address
                                    </label>
                                    <input
                                        className={sharedInputClasses}
                                        value={svcAddress}
                                        onChange={(e) =>
                                            setSvcAddress(e.target.value)
                                        }
                                        placeholder="Street address"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        City
                                    </label>
                                    <input
                                        className={sharedInputClasses}
                                        value={svcCity}
                                        onChange={(e) =>
                                            setSvcCity(e.target.value)
                                        }
                                        placeholder="City"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        State
                                    </label>
                                    <input
                                        className={sharedInputClasses}
                                        value={svcState}
                                        onChange={(e) =>
                                            setSvcState(e.target.value)
                                        }
                                        placeholder="State"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Postal code
                                    </label>
                                    <input
                                        className={sharedInputClasses}
                                        value={svcPincode}
                                        onChange={(e) =>
                                            setSvcPincode(e.target.value)
                                        }
                                        placeholder="Postal code"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-[32px] bg-white/95 p-8 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Services & addons
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Select offerings or create them on the fly.
                                </p>
                            </div>
                            {formErrors.items && (
                                <span className="rounded-full border border-red-200 bg-red-50 px-4 py-1 text-xs font-semibold text-red-500 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                                    {formErrors.items}
                                </span>
                            )}
                        </div>

                        <div className="mt-6 space-y-8">
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                        Services
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => addService(null)}
                                        className="flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                                    >
                                        <Plus size={12} />
                                        Add Service
                                    </button>
                                </div>
                                <div className="mt-4 space-y-4">
                                    {services.map((s, idx) => (
                                        <div
                                            key={`service-${idx}`}
                                            className="rounded-2xl border border-slate-100/80 bg-white/70 p-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/60"
                                        >
                                            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr),auto]">
                                                <div className="">
                                                    <Select
                                                        options={
                                                            serviceOptionsWithAdd
                                                        }
                                                        placeholder="Select service"
                                                        value={
                                                            s.id
                                                                ? serviceOptions.find(
                                                                      (o) =>
                                                                          o.value ===
                                                                          s.id
                                                                  ) || null
                                                                : null
                                                        }
                                                        onChange={(opt) => {
                                                            if (!opt)
                                                                return updateService(
                                                                    idx,
                                                                    {
                                                                        id: null,
                                                                        name: "",
                                                                        price: 0,
                                                                        duration_mins: 0,
                                                                        description_text:
                                                                            "",
                                                                    }
                                                                );
                                                            if (
                                                                opt.value ===
                                                                "__add_new__"
                                                            ) {
                                                                setTargetServiceIndex(
                                                                    idx
                                                                );
                                                                setNewService({
                                                                    name: "",
                                                                    description:
                                                                        "",
                                                                    base_price:
                                                                        "",
                                                                    duration_mins:
                                                                        "",
                                                                    active: 1,
                                                                });
                                                                setNewServiceErrors(
                                                                    {}
                                                                );
                                                                setNewServiceOpen(
                                                                    true
                                                                );
                                                                return;
                                                            }
                                                            const price =
                                                                Number(
                                                                    opt.price ??
                                                                        0
                                                                );
                                                            updateService(idx, {
                                                                id: opt.value,
                                                                name: opt.label,
                                                                price,
                                                                duration_mins:
                                                                    opt.duration_mins ||
                                                                    0,
                                                                description_text:
                                                                    opt.description_text ||
                                                                    "",
                                                            });
                                                        }}
                                                        styles={selectStyles}
                                                        classNamePrefix="ax-select"
                                                    />
                                                </div>
                                                <div className="grid gap-3 sm:grid-cols-4">
                                                    <div className="sm:col-span-2">
                                                        {s.description_text && (
                                                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                                                {
                                                                    s.description_text
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="text-right text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                        {s.duration_mins
                                                            ? `${s.duration_mins} mins • `
                                                            : ""}
                                                        Rs{" "}
                                                        {Number(
                                                            s.price || 0
                                                        ).toFixed(2)}
                                                    </div>
                                                    <div className="ml-auto">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeService(
                                                                    idx
                                                                )
                                                            }
                                                            className="flex items-center gap-1 rounded-full border border-red-200 px-4 py-1 text-xs font-semibold text-red-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            <Trash size={12} />
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                        Addons
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={addAddon}
                                        className="flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                                    >
                                        <Plus size={12} />
                                        Add addon
                                    </button>
                                </div>

                                <div className="mt-4 space-y-4">
                                    {addons.map((a, idx) => (
                                        <div
                                            key={`addon-${idx}`}
                                            className="rounded-2xl border border-slate-100/80 bg-white/70 p-4 shadow-inner dark:border-slate-800/70 dark:bg-slate-900/60"
                                        >
                                            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr),auto]">
                                                <div className="">
                                                    <Select
                                                        options={
                                                            addonOptionsWithAdd
                                                        }
                                                        placeholder="Select addon"
                                                        value={
                                                            a.id
                                                                ? addonOptions.find(
                                                                      (o) =>
                                                                          o.value ===
                                                                          a.id
                                                                  ) || null
                                                                : null
                                                        }
                                                        onChange={(opt) => {
                                                            if (!opt)
                                                                return updateAddon(
                                                                    idx,
                                                                    {
                                                                        id: null,
                                                                        name: "",
                                                                        price: 0,
                                                                        duration_mins: 0,
                                                                    }
                                                                );
                                                            if (
                                                                opt.value ===
                                                                "__add_new_addon__"
                                                            ) {
                                                                setTargetAddonIndex(
                                                                    idx
                                                                );
                                                                setNewAddon({
                                                                    name: "",
                                                                    base_price:
                                                                        "",
                                                                    duration_mins:
                                                                        "",
                                                                    active: 1,
                                                                });
                                                                setNewAddonErrors(
                                                                    {}
                                                                );
                                                                setNewAddonOpen(
                                                                    true
                                                                );
                                                                return;
                                                            }
                                                            updateAddon(idx, {
                                                                id: opt.value,
                                                                name: opt.label,
                                                                price: Number(
                                                                    opt.price ??
                                                                        0
                                                                ),
                                                                duration_mins:
                                                                    opt.duration_mins ||
                                                                    0,
                                                            });
                                                        }}
                                                        styles={selectStyles}
                                                        classNamePrefix="ax-select"
                                                    />
                                                </div>
                                                <div className="grid gap-3 sm:grid-cols-4">
                                                    <div className="sm:col-span-2">
                                                        &nbsp;
                                                    </div>
                                                    <div className="text-right text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                        {a.duration_mins
                                                            ? `${a.duration_mins} mins • `
                                                            : ""}
                                                        Rs{" "}
                                                        {Number(
                                                            a.price || 0
                                                        ).toFixed(2)}
                                                    </div>
                                                    <div className="ml-auto">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeAddon(idx)
                                                            }
                                                            className="flex items-center gap-1 rounded-full border border-red-200 px-4 py-1 text-xs font-semibold text-red-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            <Trash size={12} />
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid gap-4 md:grid-cols-3">
                                {summaryCards.map((card) => (
                                    <div
                                        key={card.label}
                                        className="rounded-[24px] border border-slate-100/80 bg-white/70 px-5 py-4 text-center shadow-inner dark:border-slate-800/70 dark:bg-slate-900/60"
                                    >
                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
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
                        </div>
                    </section>

                    <section className="grid gap-6 lg:grid-cols-2">
                        <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Schedule
                            </p>
                            <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                <div className="sm:col-span-1">
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Date
                                    </label>
                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) =>
                                            setDate(e.target.value)
                                        }
                                        className={sharedInputClasses}
                                    />
                                    {formErrors.date && (
                                        <small className="text-xs text-red-500">
                                            {formErrors.date}
                                        </small>
                                    )}
                                </div>
                                <div>
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Start time
                                    </label>
                                    <input
                                        type="time"
                                        value={startTime}
                                        onChange={(e) =>
                                            setStartTime(e.target.value)
                                        }
                                        className={sharedInputClasses}
                                    />
                                    {formErrors.startTime && (
                                        <small className="text-xs text-red-500">
                                            {formErrors.startTime}
                                        </small>
                                    )}
                                </div>
                                <div>
                                    <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        End time
                                    </label>
                                    <input
                                        type="time"
                                        value={endTime}
                                        onChange={(e) =>
                                            setEndTime(e.target.value)
                                        }
                                        className={sharedInputClasses}
                                    />
                                    {formErrors.endTime && (
                                        <small className="text-xs text-red-500">
                                            {formErrors.endTime}
                                        </small>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="rounded-[32px] bg-white/95 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Notes & confirmation
                            </p>
                            <textarea
                                className={`${sharedTextareaClasses} mt-4`}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add client reminders, prep steps, allergies..."
                            />
                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleSave}
                                className="mt-4 w-full rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-fuchsia-900/50"
                            >
                                {loading ? "Saving..." : "Save Appointment"}
                            </button>
                        </div>
                    </section>
                </div>
            </div>

            {newServiceOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                Add new service
                            </h3>
                            <button
                                className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                onClick={() => setNewServiceOpen(false)}
                            >
                                Close
                            </button>
                        </div>
                        <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
                            <div className="md:col-span-2">
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Name *
                                </label>
                                <input
                                    className={sharedInputClasses}
                                    value={newService.name}
                                    onChange={(e) =>
                                        setNewService({
                                            ...newService,
                                            name: e.target.value,
                                        })
                                    }
                                />
                                {newServiceErrors.name && (
                                    <small className="text-xs text-red-500">
                                        {newServiceErrors.name}
                                    </small>
                                )}
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Base price *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    className={sharedInputClasses}
                                    value={newService.base_price}
                                    onChange={(e) =>
                                        setNewService({
                                            ...newService,
                                            base_price: e.target.value,
                                        })
                                    }
                                />
                                {newServiceErrors.base_price && (
                                    <small className="text-xs text-red-500">
                                        {newServiceErrors.base_price}
                                    </small>
                                )}
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Duration (mins) *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    className={sharedInputClasses}
                                    value={newService.duration_mins}
                                    onChange={(e) =>
                                        setNewService({
                                            ...newService,
                                            duration_mins: e.target.value,
                                        })
                                    }
                                />
                                {newServiceErrors.duration_mins && (
                                    <small className="text-xs text-red-500">
                                        {newServiceErrors.duration_mins}
                                    </small>
                                )}
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Description
                                </label>
                                <textarea
                                    className={sharedTextareaClasses}
                                    value={newService.description}
                                    onChange={(e) =>
                                        setNewService({
                                            ...newService,
                                            description: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                onClick={() => setNewServiceOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 hover:opacity-90 dark:shadow-fuchsia-900/50"
                                onClick={async () => {
                                    const errs = {};
                                    if (!newService.name.trim())
                                        errs.name = "Name is required";
                                    if (
                                        newService.base_price === "" ||
                                        Number(newService.base_price) < 0
                                    )
                                        errs.base_price = "Enter valid price";
                                    if (
                                        newService.duration_mins === "" ||
                                        Number(newService.duration_mins) < 0
                                    )
                                        errs.duration_mins =
                                            "Enter valid duration";
                                    setNewServiceErrors(errs);
                                    if (Object.keys(errs).length > 0) return;
                                    try {
                                        const payload = {
                                            name: newService.name.trim(),
                                            description:
                                                newService.description || "",
                                            base_price: Number(
                                                newService.base_price || 0
                                            ),
                                            duration_mins: Number(
                                                newService.duration_mins || 0
                                            ),
                                            active: 1,
                                        };
                                        const created = await apiRequest(
                                            API_ENDPOINTS.SERVICE_CREATE,
                                            "POST",
                                            payload
                                        );
                                        const createdData =
                                            created?.data || created || {};
                                        const opt = {
                                            value:
                                                createdData.id ||
                                                createdData.service_id,
                                            label:
                                                createdData.name ||
                                                payload.name,
                                            price: Number(
                                                createdData.base_price ??
                                                    createdData.price ??
                                                    payload.base_price
                                            ),
                                            duration_mins: Number(
                                                createdData.duration_mins ??
                                                    payload.duration_mins
                                            ),
                                            description_text:
                                                createdData.description ||
                                                payload.description,
                                        };
                                        setServiceOptions((prev) => [
                                            ...prev,
                                            opt,
                                        ]);
                                        if (targetServiceIndex !== null) {
                                            updateService(targetServiceIndex, {
                                                id: opt.value,
                                                name: opt.label,
                                                price: opt.price,
                                                duration_mins:
                                                    opt.duration_mins,
                                                description_text:
                                                    opt.description_text,
                                            });
                                        }
                                        setNewServiceOpen(false);
                                        showSuccess("Service added.", {
                                            autoClose: 2500,
                                            toastId: "svc-added",
                                        });
                                    } catch (e) {
                                        showError(
                                            e.message ||
                                                "Failed to add service",
                                            { autoClose: 3500 }
                                        );
                                    }
                                }}
                            >
                                Save service
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {newAddonOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                Add new addon
                            </h3>
                            <button
                                className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                onClick={() => setNewAddonOpen(false)}
                            >
                                Close
                            </button>
                        </div>
                        <div className="mt-4 grid gap-4 text-sm">
                            <div>
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Name *
                                </label>
                                <input
                                    className={sharedInputClasses}
                                    value={newAddon.name}
                                    onChange={(e) =>
                                        setNewAddon({
                                            ...newAddon,
                                            name: e.target.value,
                                        })
                                    }
                                />
                                {newAddonErrors.name && (
                                    <small className="text-xs text-red-500">
                                        {newAddonErrors.name}
                                    </small>
                                )}
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Base price *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    className={sharedInputClasses}
                                    value={newAddon.base_price}
                                    onChange={(e) =>
                                        setNewAddon({
                                            ...newAddon,
                                            base_price: e.target.value,
                                        })
                                    }
                                />
                                {newAddonErrors.base_price && (
                                    <small className="text-xs text-red-500">
                                        {newAddonErrors.base_price}
                                    </small>
                                )}
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Duration (mins) *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    className={sharedInputClasses}
                                    value={newAddon.duration_mins}
                                    onChange={(e) =>
                                        setNewAddon({
                                            ...newAddon,
                                            duration_mins: e.target.value,
                                        })
                                    }
                                />
                                {newAddonErrors.duration_mins && (
                                    <small className="text-xs text-red-500">
                                        {newAddonErrors.duration_mins}
                                    </small>
                                )}
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                onClick={() => setNewAddonOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 hover:opacity-90 dark:shadow-fuchsia-900/50"
                                onClick={async () => {
                                    const errs = {};
                                    if (!newAddon.name.trim())
                                        errs.name = "Name is required";
                                    if (
                                        newAddon.base_price === "" ||
                                        Number(newAddon.base_price) < 0
                                    )
                                        errs.base_price = "Enter valid price";
                                    if (
                                        newAddon.duration_mins === "" ||
                                        Number(newAddon.duration_mins) < 0
                                    )
                                        errs.duration_mins =
                                            "Enter valid duration";
                                    setNewAddonErrors(errs);
                                    if (Object.keys(errs).length > 0) return;
                                    try {
                                        const payload = {
                                            name: newAddon.name.trim(),
                                            base_price: Number(
                                                newAddon.base_price || 0
                                            ),
                                            duration_mins: Number(
                                                newAddon.duration_mins || 0
                                            ),
                                            active: 1,
                                        };
                                        const created = await apiRequest(
                                            API_ENDPOINTS.ADDON_CREATE,
                                            "POST",
                                            payload
                                        );
                                        const createdData =
                                            created?.data || created || {};
                                        const opt = {
                                            value:
                                                createdData.id ||
                                                createdData.addon_id,
                                            label:
                                                createdData.name ||
                                                payload.name,
                                            price: Number(
                                                createdData.base_price ??
                                                    createdData.price ??
                                                    payload.base_price
                                            ),
                                            duration_mins:
                                                Number(
                                                    createdData.duration_mins ??
                                                        payload.duration_mins
                                                ) || 0,
                                        };
                                        setAddonOptions((prev) => [
                                            ...prev,
                                            opt,
                                        ]);
                                        if (targetAddonIndex !== null) {
                                            updateAddon(targetAddonIndex, {
                                                id: opt.value,
                                                name: opt.label,
                                                price: opt.price,
                                                duration_mins:
                                                    opt.duration_mins,
                                            });
                                        }
                                        setNewAddonOpen(false);
                                        showSuccess("Addon added.", {
                                            autoClose: 2500,
                                            toastId: "addon-added",
                                        });
                                    } catch (e) {
                                        showError(
                                            e.message || "Failed to add addon",
                                            { autoClose: 3500 }
                                        );
                                    }
                                }}
                            >
                                Save addon
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
