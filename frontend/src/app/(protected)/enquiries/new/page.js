"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Select from "react-select";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    showError,
    showSuccess,
} from "@/components/protected/common/AxToastMessage";

const initialForm = {
    name: "",
    email: "",
    phone: "",
    service_id: "",
    desired_at: "",
    notes: "",
};

export default function NewEnquiryPage() {
    const { theme } = useTheme();
    const router = useRouter();

    const [form, setForm] = useState(initialForm);
    const [formErrors, setFormErrors] = useState({});
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [serviceOptions, setServiceOptions] = useState([]);
    const [servicesLoading, setServicesLoading] = useState(false);

    const customStyles = {
        control: (base, state) => ({
            ...base,
            minHeight: "46px",
            borderRadius: "16px",
            borderColor: state.isFocused ? "#F0ABFC" : "#E2E8F0",
            backgroundColor: "transparent",
            boxShadow: state.isFocused
                ? "0 0 0 2px rgba(217, 70, 239, 0.15)"
                : "none",
            "&:hover": { borderColor: "#F0ABFC" },
        }),
        dropdownIndicator: (base) => ({ ...base, padding: "0 10px" }),
        indicatorSeparator: () => ({ display: "none" }),
        valueContainer: (base) => ({ ...base, padding: "0 12px" }),
        menu: (base) => ({
            ...base,
            borderRadius: "16px",
            overflow: "hidden",
            marginTop: 4,
        }),
    };

    useEffect(() => {
        const loadServices = async () => {
            try {
                setServicesLoading(true);
                const resp = await apiRequest(
                    API_ENDPOINTS.SERVICES_BY_ARTIST,
                    "GET"
                );
                const svcList = (resp?.data || resp || []).map((svc) => ({
                    value: svc.id || svc.service_id,
                    label: svc.name || svc.service_name,
                }));
                setServiceOptions(svcList);
            } catch (err) {
                console.error("Failed to load services", err);
                setServiceOptions([]);
                setError(
                    "Unable to load services. Please refresh or create a service first."
                );
            } finally {
                setServicesLoading(false);
            }
        };
        loadServices();
    }, []);

    const validateField = (name, value) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[0-9]{6,15}$/;

        switch (name) {
            case "name":
                return value.trim() ? "" : "Name is required";
            case "email":
                if (!value) return "Email is required";
                return emailRegex.test(value)
                    ? ""
                    : "Enter a valid email address";
            case "phone":
                if (!value) return "Phone number is required";
                return phoneRegex.test(value) ? "" : "Enter 6-15 digits";
            case "service_id":
                return value ? "" : "Select a service";
            case "desired_at":
                return value ? "" : "Desired date & time is required";
            default:
                return "";
        }
    };

    const setFieldError = (name, message) => {
        setFormErrors((prev) => {
            const next = { ...prev };
            if (message) next[name] = message;
            else delete next[name];
            return next;
        });
    };

    const updateField = (name, value) => {
        setForm((prev) => ({ ...prev, [name]: value }));
        const msg = validateField(name, value);
        setFieldError(name, msg);
        setError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        updateField(name, value);
    };

    const handlePhoneChange = (event) => {
        const digitsOnly = (event.target.value || "").replace(/\D/g, "");
        updateField("phone", digitsOnly.slice(0, 15));
    };

    const validateForm = () => {
        const fieldsToCheck = [
            "name",
            "email",
            "phone",
            "service_id",
            "desired_at",
        ];
        const errors = {};
        let isValid = true;
        fieldsToCheck.forEach((field) => {
            const msg = validateField(field, form[field]);
            if (msg) {
                errors[field] = msg;
                isValid = false;
            }
        });
        setFormErrors(errors);
        return isValid;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;
        setLoading(true);
        try {
            const payload = {
                ...form,
                service_id: form.service_id ? Number(form.service_id) : null,
                desired_at: form.desired_at
                    ? new Date(form.desired_at).toISOString()
                    : null,
            };
            const response = await apiRequest(
                API_ENDPOINTS.ENQUIRY_CREATE,
                "POST",
                payload
            );
            if (response) {
                showSuccess(response?.message);
                router.push("/enquiries");
            }
        } catch (err) {
            showError(e.message || "Failed to create enquiry");
        } finally {
            setLoading(false);
        }
    };

    const sharedInputClasses =
        "mt-2 w-full rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm text-slate-700 transition focus:border-fuchsia-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-200 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100";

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
                                    Enquiry intake
                                </p>
                                <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                                    New Enquiry
                                </h1>
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                    Capture lead details with the same luxe
                                    experience as your client onboarding flow.
                                </p>
                            </div>
                            <Link
                                href="/enquiries"
                                className="inline-flex items-center gap-2 rounded-full border border-fuchsia-200/70 px-6 py-2 text-sm font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500/50 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                            >
                                <ArrowLeft className="h-4 w-4" /> Back to
                                enquiries
                            </Link>
                        </div>
                    </header>

                    {error && (
                        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-800/50 dark:bg-red-900/30 dark:text-red-200">
                            {error}
                        </div>
                    )}

                    <section className="rounded-[32px] bg-white/90 p-8 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <form className="space-y-10" onSubmit={handleSubmit}>
                            <div className="grid gap-8 lg:grid-cols-2">
                                <div className="space-y-6">
                                    <div>
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            Full Name *
                                        </label>
                                        <input
                                            name="name"
                                            type="text"
                                            value={form.name}
                                            onChange={handleChange}
                                            placeholder="e.g. Priya Kapoor"
                                            className={sharedInputClasses}
                                        />
                                        {formErrors.name && (
                                            <small className="mt-1 block text-xs text-red-500">
                                                {formErrors.name}
                                            </small>
                                        )}
                                    </div>

                                    <div className="grid gap-6 md:grid-cols-2">
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Email
                                            </label>
                                            <input
                                                name="email"
                                                type="email"
                                                value={form.email}
                                                onChange={handleChange}
                                                placeholder="priya@example.com"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.email && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.email}
                                                </small>
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Phone
                                            </label>
                                            <input
                                                name="phone"
                                                type="tel"
                                                value={form.phone}
                                                onChange={handlePhoneChange}
                                                placeholder="10 digit phone"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.phone && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.phone}
                                                </small>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            Desired service *
                                        </label>
                                        <div className="mt-2">
                                            <Select
                                                name="service_id"
                                                options={serviceOptions}
                                                value={
                                                    serviceOptions.find(
                                                        (opt) =>
                                                            opt.value ===
                                                            form.service_id
                                                    ) || null
                                                }
                                                isLoading={servicesLoading}
                                                placeholder={
                                                    servicesLoading
                                                        ? "Loading services..."
                                                        : "Select service"
                                                }
                                                onChange={(selected) => {
                                                    updateField(
                                                        "service_id",
                                                        selected
                                                            ? selected.value
                                                            : ""
                                                    );
                                                }}
                                                styles={customStyles}
                                            />
                                        </div>
                                        {formErrors.service_id && (
                                            <small className="mt-1 block text-xs text-red-500">
                                                {formErrors.service_id}
                                            </small>
                                        )}
                                    </div>

                                    <div>
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            Desired date & time *
                                        </label>
                                        <input
                                            name="desired_at"
                                            type="datetime-local"
                                            value={form.desired_at}
                                            onChange={handleChange}
                                            className={sharedInputClasses}
                                        />
                                        {formErrors.desired_at && (
                                            <small className="mt-1 block text-xs text-red-500">
                                                {formErrors.desired_at}
                                            </small>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div>
                                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            Notes
                                        </p>
                                        <textarea
                                            name="notes"
                                            value={form.notes}
                                            onChange={handleChange}
                                            rows={10}
                                            placeholder="Share moodboards, preferred artists, travel constraints, etc."
                                            className={sharedInputClasses}
                                        />
                                    </div>

                                    <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            Quick tip
                                        </p>
                                        <p className="mt-2 text-sm">
                                            Include any prep instructions in
                                            notes so you can convert enquiries
                                            into confirmed appointments faster.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    Fields marked * are required
                                </p>
                                <div className="ml-auto flex flex-1 justify-end gap-3 sm:flex-none">
                                    <Link
                                        href="/enquiries"
                                        className="flex flex-1 items-center justify-center rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none"
                                    >
                                        Cancel
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="flex flex-1 items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-fuchsia-900/50 sm:flex-none"
                                    >
                                        {loading ? "Saving..." : "Save enquiry"}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}
