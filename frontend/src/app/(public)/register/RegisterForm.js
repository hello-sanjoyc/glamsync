"use client";

import { useState, useEffect } from "react";
import Select from "react-select";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";

export default function RegisterForm() {
    const customStyles = {
        control: (base, state) => ({
            ...base,
            minHeight: "48px",
            borderRadius: 0,
            borderWidth: "1px",
            borderColor: state.isFocused ? "#e51669" : "#efb7a7",
            backgroundColor: "#ffffff",
            boxShadow: "none",
            transition: "border-color 150ms ease, box-shadow 150ms ease",
            "&:hover": {
                borderColor: "#e51669",
            },
        }),
        dropdownIndicator: (base) => ({
            ...base,
            padding: "6px",
            color: "#8a3c64",
        }),
        valueContainer: (base) => ({
            ...base,
            padding: "0 16px",
        }),
        input: (base) => ({
            ...base,
            margin: 0,
            padding: 0,
        }),
        placeholder: (base) => ({
            ...base,
            color: "#b47a97",
        }),
        singleValue: (base) => ({
            ...base,
            color: "#250019",
            fontWeight: 500,
        }),
        menu: (base) => ({
            ...base,
            borderRadius: 0,
            overflow: "hidden",
            border: "1px solid #efb7a7",
            boxShadow: "none",
            padding: "4px",
        }),
        option: (base, state) => ({
            ...base,
            borderRadius: 0,
            margin: "2px 0",
            backgroundColor: state.isSelected
                ? "#410825"
                : state.isFocused
                ? "#f8e9e1"
                : "transparent",
            color: state.isSelected ? "#ffffff" : "#250019",
            fontWeight: state.isSelected ? 600 : 500,
        }),
    };

    const inputClasses =
        "w-full border border-[#efb7a7] bg-white px-4 py-3 text-[15px] font-medium text-[#250019] placeholder:text-[#b47a97] transition focus:border-[#e51669] focus:outline-none";

    const router = useRouter();

    const initialValue = {
        artist_name: "",
        artist_brand_name: "",
        artist_email: "",
        artist_phone: "",
        artist_address_line1: "",
        artist_address_line2: "",
        artist_city: "",
        artist_state: "",
        artist_postal_code: "",
        artist_country: "",
        artist_timezone: "",
        artist_utc_offset: "",
        artist_country_calling_code: "",
        artist_tax_percent: "",
        artist_logo_url: "",
        artist_password: "",
        artist_password2: "",
        plan_id: "",
        billing_cycle: "monthly",
    };

    const [isClient, setIsClient] = useState(false);
    const [form, setForm] = useState(initialValue);
    const [formErrors, setFormErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [buttonText, setButtonText] = useState("Register");

    const [countries, setCountries] = useState([]);
    const [countryLoading, setCountryLoading] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const searchParams = useSearchParams();

    // Pre-fill plan selection from pricing CTA
    useEffect(() => {
        const selectedPlanId = searchParams.get("plan_id");
        const selectedBillingCycle = searchParams.get("billing_cycle");

        if (selectedPlanId || selectedBillingCycle) {
            setForm((prevForm) => ({
                ...prevForm,
                plan_id: selectedPlanId || prevForm.plan_id,
                artist_plan: selectedPlanId || prevForm.artist_plan,
                billing_cycle: selectedBillingCycle || prevForm.billing_cycle,
            }));
        }
    }, [searchParams]);

    //fetch data from GEO LOCATION
    useEffect(() => {
        const fetchGeoData = async () => {
            try {
                setCountryLoading(true);
                const response = await apiRequest(
                    API_ENDPOINTS.GEO_LOCATION,
                    "GET"
                );

                if (response) {
                    setForm((prevForm) => ({
                        ...prevForm,
                        artist_city: response.city || "",
                        artist_state: response.region || "",
                        artist_postal_code: response.postal || "",
                        artist_country: response.country_code || "",
                        artist_timezone: response.timezone || "",
                        artist_utc_offset: response.utc_offset || "",
                        artist_country_calling_code:
                            response.country_calling_code || "",
                    }));
                } else {
                    throw new Error("Invalid data format.");
                }
            } catch (err) {
                console.error("Failed to fetch IP related data:", err.message);
                setError(
                    "Unable to load data from IP address. Please try again later."
                );
            } finally {
                setCountryLoading(false);
            }
        };
        fetchGeoData();
    }, []);

    // Fetch countries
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

    // Handle basic input changes
    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError("");
    };

    // Validation
    const validateForm = () => {
        const {
            artist_name,
            artist_brand_name,
            artist_email,
            artist_phone,
            artist_address_line1,
            artist_city,
            artist_state,
            artist_postal_code,
            artist_country,
            artist_password,
            artist_password2,
        } = form;

        const errors = {};
        let isValid = true;

        if (artist_name.trim() === "") {
            isValid = false;
            errors.artist_name = "Fullname is required";
        }
        if (artist_brand_name.trim() === "") {
            isValid = false;
            errors.artist_brand_name = "Brand/Studio name is required";
        }
        if (artist_email === "") {
            isValid = false;
            errors.artist_email = "Email address is required";
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(artist_email)) {
            isValid = false;
            errors.artist_email = "Enter a valid email address";
        }

        if (artist_phone === "") {
            isValid = false;
            errors.artist_phone = "Phone number is required";
        }
        const phoneRegex = /^[0-9]{10,15}$/;
        if (!phoneRegex.test(artist_phone)) {
            isValid = false;
            errors.artist_phone = "Enter a valid phone number";
        }
        if (artist_address_line1 === "") {
            isValid = false;
            errors.artist_address_line1 = "Address is required";
        }
        if (artist_city === "") {
            isValid = false;
            errors.artist_city = "City is required";
        }
        if (artist_state === "") {
            isValid = false;
            errors.artist_state = "State/Region is required";
        }
        if (artist_postal_code === "") {
            isValid = false;
            errors.artist_postal_code = "Postal code is required";
        }
        if (artist_country === "") {
            isValid = false;
            errors.artist_country = "Country is required";
        }
        if (artist_password.trim() === "") {
            isValid = false;
            errors.artist_password = "Password is required";
        }
        if (artist_password.length < 6) {
            isValid = false;
            errors.artist_password = "At least 6 characters long";
        }
        if (artist_password.trim() !== artist_password2.trim()) {
            isValid = false;
            errors.artist_password2 = "Password does not match";
        }

        setFormErrors(errors);
        return isValid;
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsSubmitting(true);
        setButtonText("Submitting...");

        try {
            setLoading(true);
            //setError("");

            const data = await apiRequest(API_ENDPOINTS.REGISTER, "POST", form);

            if (data?.token) localStorage.setItem("authToken", data.token);
            if (data?.refresh_token)
                localStorage.setItem("refreshToken", data.refresh_token);
            if (data?.artist) {
                localStorage.setItem("authName", data.artist.name);
                localStorage.setItem("authEmail", data.artist.email);
                localStorage.setItem("authLogo", data.artist.logo_url || "");
                localStorage.setItem("authPlan", data.artist.plan_name || "");
            }

            if (data?.token) {
                router.push("/dashboard");
            } else {
                router.push("/login");
            }
        } catch (err) {
            setError(err.message || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
            setIsSubmitting(false);
            setButtonText("Register");
        }
    };

    if (!isClient) return null;

    return (
        <form
            onSubmit={handleSubmit}
            className="w-full space-y-8 border border-[#efb7a7] bg-[#fbf3ed] px-8 py-10 lg:px-10"
        >
            <div>
                <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#e51669]">
                    Artist onboarding
                </p>
                <h2 className="mt-5 font-serif text-[40px] font-normal leading-none tracking-[-0.025em] text-[#632274]">
                    Register your GlamSync studio
                </h2>
                <p className="mt-5 text-[16px] font-medium leading-[1.5] text-[#8a3c64]">
                    Share your studio details, sync your timezone, and set up a
                    focused workspace for bookings and client management.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 text-xs">
                    {[
                        "Free beta access",
                        "Secure client vault",
                        "Instant timezone sync",
                    ].map((pill) => (
                        <span
                            key={pill}
                            className="border border-[#efb7a7] bg-[#f9ded3] px-3 py-1 font-semibold text-[#632274]"
                        >
                            {pill}
                        </span>
                    ))}
                </div>
            </div>

            {error && (
                <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                </p>
            )}

            {/* Hidden syncing fields */}
            <input type="hidden" name="plan_id" value={form.plan_id} />
            <input
                type="hidden"
                name="billing_cycle"
                value={form.billing_cycle}
            />
            <input
                type="hidden"
                name="artist_timezone"
                value={form.artist_timezone}
            />
            <input
                type="hidden"
                name="artist_utc_offset"
                value={form.artist_utc_offset}
            />
            <input
                type="hidden"
                name="artist_country_calling_code"
                value={form.artist_country_calling_code}
            />

            <div className="grid gap-5 md:grid-cols-2">
                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Full Name *
                    </label>
                    <input
                        name="artist_name"
                        type="text"
                        value={form.artist_name}
                        onChange={handleChange}
                        placeholder="e.g. Alicia Rodrigues"
                        className={inputClasses}
                    />
                    {formErrors.artist_name && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_name}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Brand/Studio Name *
                    </label>
                    <input
                        name="artist_brand_name"
                        type="text"
                        value={form.artist_brand_name}
                        onChange={handleChange}
                        placeholder="e.g. Glamour Touch Studio"
                        className={inputClasses}
                    />
                    {formErrors.artist_brand_name && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_brand_name}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Email Address *
                    </label>
                    <input
                        name="artist_email"
                        type="text"
                        value={form.artist_email}
                        onChange={handleChange}
                        placeholder="e.g. alicia@example.com"
                        className={inputClasses}
                    />
                    {formErrors.artist_email && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_email}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Phone Number *
                    </label>
                    <input
                        name="artist_phone"
                        type="text"
                        value={form.artist_phone}
                        onChange={handleChange}
                        placeholder="e.g. 9812345678"
                        className={inputClasses}
                    />
                    {formErrors.artist_phone && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_phone}
                        </small>
                    )}
                </div>

                <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Address *
                    </label>
                    <input
                        name="artist_address_line1"
                        type="text"
                        value={form.artist_address_line1}
                        onChange={handleChange}
                        placeholder="e.g. 12 Palm Street"
                        className={inputClasses}
                    />
                    {formErrors.artist_address_line1 && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_address_line1}
                        </small>
                    )}
                </div>

                <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Address (optional)
                    </label>
                    <input
                        name="artist_address_line2"
                        type="text"
                        value={form.artist_address_line2}
                        onChange={handleChange}
                        placeholder="e.g. Near City Center Mall"
                        className={inputClasses}
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        City *
                    </label>
                    <input
                        name="artist_city"
                        type="text"
                        value={form.artist_city}
                        onChange={handleChange}
                        placeholder="e.g. Mumbai"
                        className={inputClasses}
                    />
                    {formErrors.artist_city && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_city}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        State/Region *
                    </label>
                    <input
                        name="artist_state"
                        type="text"
                        value={form.artist_state}
                        onChange={handleChange}
                        placeholder="e.g. Maharashtra"
                        className={inputClasses}
                    />
                    {formErrors.artist_state && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_state}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Postal Code *
                    </label>
                    <input
                        name="artist_postal_code"
                        type="text"
                        value={form.artist_postal_code}
                        onChange={handleChange}
                        placeholder="e.g. 400001"
                        className={inputClasses}
                    />
                    {formErrors.artist_postal_code && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_postal_code}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Country *
                    </label>
                    <Select
                        name="artist_country"
                        options={countries.map((c) => ({
                            value: c.country_code,
                            label: c.country_name,
                        }))}
                        value={
                            countries
                                .map((c) => ({
                                    value: c.country_code,
                                    label: c.country_name,
                                }))
                                .find(
                                    (opt) => opt.value === form.artist_country
                                ) || null
                        }
                        isLoading={countryLoading}
                        placeholder={
                            countryLoading
                                ? "Loading countries..."
                                : "Select Country"
                        }
                        onChange={(selected) => {
                            setForm({
                                ...form,
                                artist_country: selected ? selected.value : "",
                                artist_timezone: "",
                            });
                        }}
                        styles={customStyles}
                        className="text-sm"
                    />
                    {formErrors.artist_country && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_country}
                        </small>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Password *
                    </label>
                    <input
                        type="password"
                        name="artist_password"
                        value={form.artist_password}
                        onChange={handleChange}
                        placeholder="Enter a strong password"
                        className={inputClasses}
                    />
                    {formErrors.artist_password && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_password}
                        </small>
                    )}
                </div>
                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#632274]">
                        Confirm Password *
                    </label>
                    <input
                        type="password"
                        name="artist_password2"
                        value={form.artist_password2}
                        onChange={handleChange}
                        placeholder="Re-type password"
                        className={inputClasses}
                    />
                    {formErrors.artist_password2 && (
                        <small className="mt-1 block text-xs font-medium text-red-700">
                            {formErrors.artist_password2}
                        </small>
                    )}
                </div>
            </div>

            <div className="space-y-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex h-[58px] w-full items-center justify-center bg-[#e51669] px-8 text-[16px] font-semibold text-white transition hover:bg-[#cf125c] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70"
                >
                    {loading ? "Submitting..." : "Create account"}
                </button>
                <p className="text-center text-xs font-medium text-[#8a3c64]">
                    We’ll send a confirmation email once your artistry hub is
                    live.
                </p>
            </div>
        </form>
    );
}
