"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import Select from "react-select";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { getArtistId } from "@/utility/helper.js";
import {
    showError,
    showSuccess,
} from "@/components/protected/common/AxToastMessage";

export default function NewClientPage() {
    const { theme } = useTheme();
    const router = useRouter();

    const customStyles = {
        control: (base, state) => ({
            ...base,
            minHeight: "46px",
            borderRadius: "16px",
            borderColor: state.isFocused ? "#F0ABFC" : "#E2E8F0",
            backgroundColor: "transparent",
            boxShadow: state.isFocused
                ? "0 0 0 2px rgba(217, 70, 239, 0.2)"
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

    const initialForm = {
        client_name: "",
        client_email: "",
        client_phone: "",
        client_date_of_birth: "",
        client_gender: "",
        client_address: "",
        client_city: "",
        client_state: "",
        client_country: "",
        client_notes: "",
    };

    const [form, setForm] = useState(initialForm);
    const [countries, setCountries] = useState([]);
    const [countryLoading, setCountryLoading] = useState(false);
    const [error, setError] = useState("");
    const [formErrors, setFormErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const validateField = (name, value) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[0-9]{10}$/;
        const allowedGenders = new Set([
            "Female",
            "Male",
            "Other",
            "Prefer not to say",
        ]);

        switch (name) {
            case "client_name":
                return value.trim() ? "" : "Fullname is required";
            case "client_email":
                if (!value) return "Email address is required";
                return emailRegex.test(value)
                    ? ""
                    : "Enter a valid email address";
            case "client_phone":
                if (!value) return "Phone number is required";
                return phoneRegex.test(value)
                    ? ""
                    : "Enter a valid 10-digit phone number";
            case "client_address":
                return value ? "" : "Address is required";
            case "client_city":
                return value ? "" : "City is required";
            case "client_state":
                return value ? "" : "State/Region is required";
            case "client_country":
                return value ? "" : "Country is required";
            case "client_gender":
                if (!value) return "Gender is required";
                return allowedGenders.has(value)
                    ? ""
                    : "Invalid gender selected";
            case "client_date_of_birth": {
                if (!value) return "Date of birth is required";
                const dob = new Date(`${value}T00:00:00`);
                if (isNaN(dob.getTime())) return "Enter a valid date";
                const today = new Date();
                const minDate = new Date(
                    today.getFullYear() - 15,
                    today.getMonth(),
                    today.getDate()
                );
                return dob > minDate ? "Must be at least 15 years old" : "";
            }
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
        const err = validateField(name, value);
        setFieldError(name, err);
        setError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        updateField(name, value);
    };

    const handlePhoneChange = (event) => {
        const digitsOnly = (event.target.value || "")
            .replace(/\D/g, "")
            .slice(0, 10);
        updateField("client_phone", digitsOnly);
    };

    useEffect(() => {
        const fetchCountries = async () => {
            try {
                setCountryLoading(true);
                const response = await apiRequest(
                    API_ENDPOINTS.COUNTRIES,
                    "GET"
                );
                if (response?.data && Array.isArray(response.data)) {
                    setCountries(response.data);
                } else {
                    throw new Error("Invalid country data format.");
                }
            } catch (err) {
                console.error("Failed to fetch countries:", err.message);
                setError("Unable to load countries. Please try again later.");
            } finally {
                setCountryLoading(false);
            }
        };
        fetchCountries();
    }, []);

    useEffect(() => {
        const fetchGeoData = async () => {
            try {
                setCountryLoading(true);
                const response = await apiRequest(
                    API_ENDPOINTS.GEO_LOCATION,
                    "GET"
                );

                if (response) {
                    setForm((prevForm) => {
                        const fallbackAddressParts = [
                            response.city,
                            response.region,
                            response.country_name || response.country_code,
                        ].filter(Boolean);

                        return {
                            ...prevForm,
                            client_city: response.city || prevForm.client_city,
                            client_state:
                                response.region || prevForm.client_state,
                            client_country:
                                response.country_code ||
                                prevForm.client_country,
                            client_address:
                                prevForm.client_address ||
                                fallbackAddressParts.join(", "),
                        };
                    });
                } else {
                    throw new Error("Invalid data format.");
                }
            } catch (err) {
                console.error("Failed to fetch IP related data:", err.message);
                setError(
                    "Unable to load location data automatically. Please enter it manually."
                );
            } finally {
                setCountryLoading(false);
            }
        };
        fetchGeoData();
    }, []);

    const validateForm = () => {
        const {
            client_name,
            client_email,
            client_phone,
            client_date_of_birth,
            client_gender,
            client_address,
            client_city,
            client_state,
            client_country,
        } = form;

        const errors = {};
        let isValid = true;

        if (client_name.trim() === "") {
            isValid = false;
            errors.client_name = "Fullname is required";
        }
        if (client_email === "") {
            isValid = false;
            errors.client_email = "Email address is required";
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (client_email && !emailRegex.test(client_email)) {
            isValid = false;
            errors.client_email = "Enter a valid email address";
        }
        if (client_phone === "") {
            isValid = false;
            errors.client_phone = "Phone number is required";
        }
        const phoneRegex = /^[0-9]{10}$/;
        if (client_phone && !phoneRegex.test(client_phone)) {
            isValid = false;
            errors.client_phone = "Enter a valid 10-digit phone number";
        }
        if (client_address === "") {
            isValid = false;
            errors.client_address = "Address is required";
        }
        if (client_city === "") {
            isValid = false;
            errors.client_city = "City is required";
        }
        if (client_state === "") {
            isValid = false;
            errors.client_state = "State/Region is required";
        }
        if (client_country === "") {
            isValid = false;
            errors.client_country = "Country is required";
        }

        const allowedGenders = new Set(["Female", "Male", "Other"]);
        if ((client_gender || "").trim() === "") {
            isValid = false;
            errors.client_gender = "Gender is required";
        } else if (!allowedGenders.has(client_gender)) {
            isValid = false;
            errors.client_gender = "Invalid gender selected";
        }

        if ((client_date_of_birth || "").trim() === "") {
            isValid = false;
            errors.client_date_of_birth = "Date of birth is required";
        } else {
            const dob = new Date(`${client_date_of_birth}T00:00:00`);
            if (isNaN(dob.getTime())) {
                isValid = false;
                errors.client_date_of_birth = "Enter a valid date";
            } else {
                const today = new Date();
                const minDate = new Date(
                    today.getFullYear() - 15,
                    today.getMonth(),
                    today.getDate()
                );
                if (dob > minDate) {
                    isValid = false;
                    errors.client_date_of_birth =
                        "Must be at least 15 years old";
                }
            }
        }

        setFormErrors(errors);
        return isValid;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;
        setLoading(true);
        try {
            const endpoint = `${API_ENDPOINTS.CLIENT_CREATE}`;
            const response = await apiRequest(endpoint, "POST", form);

            if (response) {
                showSuccess(response?.message);
                router.push("/clients");
            }
        } catch (err) {
            showError(err.message || "Failed to create client");
        } finally {
            setLoading(false);
        }
    };

    const today = new Date();
    const minDobDate = new Date(
        today.getFullYear() - 15,
        today.getMonth(),
        today.getDate()
    );
    const maxDobStr = `${minDobDate.getFullYear()}-${String(
        minDobDate.getMonth() + 1
    ).padStart(2, "0")}-${String(minDobDate.getDate()).padStart(2, "0")}`;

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
                                    Client onboarding
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    Add a new client
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Mirror the polish of the rest of your
                                    dashboard while capturing every detail.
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

                    <section className="rounded-[32px] bg-white/95 p-8 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <form
                            onSubmit={handleSubmit}
                            noValidate
                            className="space-y-8"
                        >
                            {error && (
                                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                                    {error}
                                </p>
                            )}

                            <div className="space-y-8">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        Basic details
                                    </p>
                                    <div className="mt-4 grid gap-5 md:grid-cols-2">
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Full Name *
                                            </label>
                                            <input
                                                name="client_name"
                                                type="text"
                                                value={form.client_name}
                                                onChange={handleChange}
                                                placeholder="e.g. Alicia Rodrigues"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_name && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_name}
                                                </small>
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Email Address *
                                            </label>
                                            <input
                                                name="client_email"
                                                type="email"
                                                value={form.client_email}
                                                onChange={handleChange}
                                                placeholder="e.g. alicia@example.com"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_email && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_email}
                                                </small>
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Phone Number *
                                            </label>
                                            <input
                                                name="client_phone"
                                                type="tel"
                                                value={form.client_phone}
                                                onChange={handlePhoneChange}
                                                inputMode="numeric"
                                                placeholder="e.g. 9876543210"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_phone && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_phone}
                                                </small>
                                            )}
                                        </div>
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <div>
                                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    Date of Birth *
                                                </label>
                                                <input
                                                    name="client_date_of_birth"
                                                    type="date"
                                                    value={
                                                        form.client_date_of_birth
                                                    }
                                                    onChange={handleChange}
                                                    max={maxDobStr}
                                                    className={
                                                        sharedInputClasses
                                                    }
                                                />
                                                {formErrors.client_date_of_birth && (
                                                    <small className="mt-1 block text-xs text-red-500">
                                                        {
                                                            formErrors.client_date_of_birth
                                                        }
                                                    </small>
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    Gender *
                                                </label>
                                                <select
                                                    name="client_gender"
                                                    value={form.client_gender}
                                                    onChange={handleChange}
                                                    className={
                                                        sharedInputClasses
                                                    }
                                                >
                                                    <option value="">
                                                        Select Gender
                                                    </option>
                                                    <option value="Female">
                                                        Female
                                                    </option>
                                                    <option value="Male">
                                                        Male
                                                    </option>
                                                    <option value="Other">
                                                        Other
                                                    </option>
                                                </select>
                                                {formErrors.client_gender && (
                                                    <small className="mt-1 block text-xs text-red-500">
                                                        {
                                                            formErrors.client_gender
                                                        }
                                                    </small>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        Address & location
                                    </p>
                                    <div className="mt-4 grid gap-5 md:grid-cols-2">
                                        <div className="md:col-span-2">
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Address *
                                            </label>
                                            <input
                                                name="client_address"
                                                type="text"
                                                value={form.client_address}
                                                onChange={handleChange}
                                                placeholder="e.g. 123 Main St, Apt 4B"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_address && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_address}
                                                </small>
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                City *
                                            </label>
                                            <input
                                                name="client_city"
                                                type="text"
                                                value={form.client_city}
                                                onChange={handleChange}
                                                placeholder="e.g. Mumbai"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_city && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_city}
                                                </small>
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                State / Region *
                                            </label>
                                            <input
                                                name="client_state"
                                                type="text"
                                                value={form.client_state}
                                                onChange={handleChange}
                                                placeholder="e.g. Maharashtra"
                                                className={sharedInputClasses}
                                            />
                                            {formErrors.client_state && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_state}
                                                </small>
                                            )}
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Country *
                                            </label>
                                            <div className="mt-2 ">
                                                <Select
                                                    name="client_country"
                                                    options={countries.map(
                                                        (country) => ({
                                                            value: country.country_code,
                                                            label: country.country_name,
                                                        })
                                                    )}
                                                    value={
                                                        countries
                                                            .map((country) => ({
                                                                value: country.country_code,
                                                                label: country.country_name,
                                                            }))
                                                            .find(
                                                                (option) =>
                                                                    option.value ===
                                                                    form.client_country
                                                            ) || null
                                                    }
                                                    isLoading={countryLoading}
                                                    placeholder={
                                                        countryLoading
                                                            ? "Loading countries..."
                                                            : "Select Country"
                                                    }
                                                    onChange={(selected) => {
                                                        const value = selected
                                                            ? selected.value
                                                            : "";
                                                        updateField(
                                                            "client_country",
                                                            value
                                                        );
                                                    }}
                                                    styles={customStyles}
                                                />
                                            </div>
                                            {formErrors.client_country && (
                                                <small className="mt-1 block text-xs text-red-500">
                                                    {formErrors.client_country}
                                                </small>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                        Notes
                                    </p>
                                    <textarea
                                        name="client_notes"
                                        value={form.client_notes}
                                        onChange={handleChange}
                                        rows={4}
                                        placeholder="Share context, allergies, reminders..."
                                        className={sharedInputClasses}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    Fields marked * are required
                                </p>
                                <div className="ml-auto flex flex-1 justify-end gap-3 sm:flex-none">
                                    <Link
                                        href="/clients"
                                        className="flex flex-1 items-center justify-center rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none"
                                    >
                                        Cancel
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="flex flex-1 items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-fuchsia-900/50 sm:flex-none"
                                    >
                                        {loading
                                            ? "Submitting..."
                                            : "Save Client"}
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
