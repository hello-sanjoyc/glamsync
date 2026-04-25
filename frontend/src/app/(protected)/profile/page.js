"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Phone,
    Mail,
    MapPin,
    X,
    Plus,
    ArrowUpRight,
    KeySquare,
    SquarePen,
    Check,
    CalendarCheck2,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    showSuccess,
    showError,
} from "@/components/protected/common/AxToastMessage.jsx";
import Image from "next/image";

const FALLBACK_AVATAR = "/avatar.png";
const FALLBACK_PLANS = [
    {
        name: "Starter",
        currency: "INR",
        price_monthly: 299,
        price_yearly: 2990,
        badge: "Popular choice",
        highlight: false,
        features: [
            "Max 49 customers",
            "3 bookings / month",
            "Email confirmations",
            "Automatic reminders",
            "Email support",
        ],
    },
    {
        name: "Professional",
        currency: "INR",
        price_monthly: 999,
        price_yearly: 9990,
        badge: "Most loved",
        highlight: true,
        features: [
            "Max 299 customers",
            "10 bookings / month",
            "SMS & email confirmations",
            "Automatic reminders",
            "Email support",
            "Basic analytics",
        ],
    },
    {
        name: "Elite",
        currency: "INR",
        price_monthly: 1999,
        price_yearly: 19990,
        badge: "Premium choice",
        highlight: false,
        features: [
            "Unlimited customers",
            "Unlimited bookings",
            "SMS & email confirmations",
            "Automatic reminders",
            "Phone + email support",
            "Advanced analytics",
            "Personalised onboarding",
        ],
    },
];

export default function ProfilePage() {
    const { theme } = useTheme();
    const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [avatarError, setAvatarError] = useState("");
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [passwordForm, setPasswordForm] = useState({
        newPassword: "",
        confirmPassword: "",
    });
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordSuccess, setPasswordSuccess] = useState("");
    const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    const [selectedService, setSelectedService] = useState(null);
    const [serviceForm, setServiceForm] = useState({
        name: "",
        description: "",
        base_price: "",
        duration_mins: "",
        active: true,
    });
    const [serviceErrors, setServiceErrors] = useState({});
    const [isServiceSaving, setIsServiceSaving] = useState(false);
    const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);
    const [selectedAddon, setSelectedAddon] = useState(null);
    const [addonForm, setAddonForm] = useState({
        name: "",
        description: "",
        base_price: "",
        duration_mins: "",
        active: true,
    });
    const [addonErrors, setAddonErrors] = useState({});
    const [isAddonSaving, setIsAddonSaving] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [profileForm, setProfileForm] = useState({
        name: "",
        brand_name: "",
        timezone: "",
        tax_percent: "",
        address_line1: "",
        address_line2: "",
        city: "",
        state: "",
        postal_code: "",
        country: "",
    });
    const [profileErrors, setProfileErrors] = useState({});
    const [isProfileSaving, setIsProfileSaving] = useState(false);
    const [isRenewing, setIsRenewing] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(false);
    const [currentPlanKey, setCurrentPlanKey] = useState(null);
    const [billingPeriod, setBillingPeriod] = useState("monthly");
    const [upgradeSubmitting, setUpgradeSubmitting] = useState(null);
    const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
    const [renewBillingCycle, setRenewBillingCycle] = useState("monthly");
    const [isConnectingCalendar, setIsConnectingCalendar] = useState(false);

    useEffect(() => {
        return () => {
            if (avatarPreview) {
                URL.revokeObjectURL(avatarPreview);
            }
        };
    }, [avatarPreview]);

    const fetchProfile = useCallback(async (withLoader = true) => {
        try {
            if (withLoader) setLoading(true);
            setError("");
            const data = await apiRequest(API_ENDPOINTS.PROFILE, "GET");
            setProfileData(data);
            setCurrentPlanKey(data?.subscription?.plan_id || "starter");
        } catch (err) {
            setError(err.message || "Failed to load profile");
        } finally {
            if (withLoader) setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const params = new URLSearchParams(window.location.search);
        const status = params.get("googleCalendar");
        if (status === "connected") {
            showSuccess("Google Calendar connected successfully.");
            params.delete("googleCalendar");
            const newUrl =
                window.location.pathname +
                (params.toString() ? `?${params.toString()}` : "") +
                window.location.hash;
            window.history.replaceState({}, "", newUrl);
        } else if (status === "error") {
            showError("Failed to connect Google Calendar. Please try again.");
            params.delete("googleCalendar");
            const newUrl =
                window.location.pathname +
                (params.toString() ? `?${params.toString()}` : "") +
                window.location.hash;
            window.history.replaceState({}, "", newUrl);
        }
    }, []);

    const openRenewModal = () => {
        setError("");
        setRenewBillingCycle(subscription?.billing_cycle || "monthly");
        setIsRenewModalOpen(true);
    };

    const closeRenewModal = () => {
        setIsRenewModalOpen(false);
        setIsRenewing(false);
    };

    const handleRenewPlan = async () => {
        try {
            setIsRenewing(true);
            setError("");
            const payload = {
                billing_cycle: renewBillingCycle,
            };
            const response = await apiRequest(
                API_ENDPOINTS.RENEW_PLAN,
                "POST",
                payload
            );
            showSuccess(
                response?.message || "Subscription renewed successfully."
            );
            closeRenewModal();
            await fetchProfile(false);
        } catch (err) {
            const message = err.message || "Failed to renew plan";
            setError(message);
            showError(message);
        } finally {
            setIsRenewing(false);
        }
    };

    const formatPlanPrice = (plan, period) => {
        const currency = (plan?.currency || "").toUpperCase();
        const price =
            period === "yearly"
                ? Number(plan?.price_yearly ?? plan?.price_monthly ?? 0)
                : Number(plan?.price_monthly ?? plan?.price_yearly ?? 0);
        if (!price) return plan?.price || "—";
        const symbol =
            currency === "INR" ? "₹" : currency === "USD" ? "$" : currency;
        return `${symbol}${price}`;
    };

    const loadPlans = useCallback(async () => {
        setPlansLoading(true);
        try {
            const resp = await apiRequest(API_ENDPOINTS.PLAN_FEATURES, "GET");
            const data = Array.isArray(resp?.data) ? resp.data : [];
            setPlans(data);
        } catch (err) {
            console.warn("Failed to load plans", err?.message);
            setPlans([]);
        } finally {
            setPlansLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isUpgradeModalOpen && plans.length === 0 && !plansLoading) {
            loadPlans();
        }
    }, [isUpgradeModalOpen, plans.length, plansLoading, loadPlans]);

    const displayPlans = useMemo(() => {
        const hasLive = plans.length > 0;
        const basePlans = hasLive
            ? [...plans].sort(
                  (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999)
              )
            : FALLBACK_PLANS;
        const highlightIndex = basePlans.length > 2 ? 1 : 0;

        return basePlans.map((plan, idx) => {
            const planId =
                plan.plan_id ||
                plan.id ||
                (plan.name
                    ? plan.name.toLowerCase().replace(/\s+/g, "-")
                    : `plan-${idx + 1}`);
            const features = (plan.features || plan.PlanFeatures || [])
                .slice()
                .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
                .map((feature) => {
                    if (typeof feature === "string") return feature;
                    const name =
                        feature.name ||
                        feature.feature_name ||
                        feature.feature_value ||
                        feature.value ||
                        "";
                    const value = feature.value ?? feature.feature_value ?? "";
                    if (name && value) return `${name}: ${value}`;
                    return name || value;
                })
                .filter(Boolean);

            const numericPrice =
                billingPeriod === "yearly"
                    ? Number(plan.price_yearly ?? plan.price_monthly ?? 0)
                    : Number(plan.price_monthly ?? plan.price_yearly ?? 0);

            return {
                plan_id: planId,
                name: plan.name || `Plan ${idx + 1}`,
                price: formatPlanPrice(plan, billingPeriod),
                badge:
                    plan.badge ||
                    FALLBACK_PLANS[idx]?.badge ||
                    (idx === highlightIndex ? "Most loved" : "Popular choice"),
                blurb:
                    plan.description ||
                    plan.blurb ||
                    `Everything you need in ${plan.name || "this plan"}.`,
                highlight: hasLive
                    ? idx === highlightIndex
                    : plan.highlight ?? idx === highlightIndex,
                features: features.length ? features : ["Curated features"],
                currency: plan.currency,
                price_monthly: plan.price_monthly,
                price_yearly: plan.price_yearly,
                plan_key: plan.plan_id || plan.id || planId,
                numericPrice,
            };
        });
    }, [plans, billingPeriod]);

    const handleUpgradePlanClick = () => {
        setIsUpgradeModalOpen(true);
    };

    const handleUpgradePlan = async (planId) => {
        try {
            setUpgradeSubmitting(planId);
            const payload = {
                plan_id: planId,
                billing_cycle: billingPeriod,
            };
            const resp = await apiRequest(
                API_ENDPOINTS.UPGRADE_PLAN,
                "POST",
                payload
            );
            showSuccess(resp?.message || "Plan upgraded successfully.");
            setIsUpgradeModalOpen(false);
            await fetchProfile(false);
        } catch (err) {
            const message = err?.message || "Failed to upgrade plan.";
            showError(message);
        } finally {
            setUpgradeSubmitting(null);
        }
    };

    const connectGoogleCalendar = async () => {
        try {
            setIsConnectingCalendar(true);
            const redirectBack = window.location.origin + "/profile";
            const resp = await apiRequest(
                `${API_ENDPOINTS.GOOGLE_AUTH}?redirect=${encodeURIComponent(
                    redirectBack
                )}&response=json`,
                "GET"
            );
            const url =
                resp?.url || resp?.authUrl || resp?.data || resp?.redirect_url;
            if (url) {
                window.location.href = url;
                return;
            }
            throw new Error("Missing Google auth URL");
        } catch (err) {
            const message =
                err?.message || "Unable to start Google Calendar connection";
            showError(message);
        } finally {
            setIsConnectingCalendar(false);
        }
    };

    const closeUpgradeModal = () => {
        setIsUpgradeModalOpen(false);
        setUpgradeSubmitting(null);
    };

    const closeAvatarModal = () => {
        setIsAvatarModalOpen(false);
        setAvatarFile(null);
        setAvatarError("");
        setAvatarPreview("");
        setIsUploadingAvatar(false);
    };

    const openAvatarModal = () => {
        setAvatarFile(null);
        setAvatarError("");
        setAvatarPreview("");
        setIsAvatarModalOpen(true);
    };

    const handleAvatarFileChange = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setAvatarError("");
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
        event.target.value = "";
    };

    const handleAvatarUpload = async () => {
        if (!avatarFile) {
            setAvatarError("Please select an image before uploading.");
            return;
        }

        try {
            setIsUploadingAvatar(true);
            setAvatarError("");
            const body = new FormData();
            body.append("context", "avatar");
            body.append("media", avatarFile);

            const response = await apiRequest(
                API_ENDPOINTS.CHANGE_AVATAR,
                "POST",
                body
            );

            showSuccess(response?.message || "Avatar updated successfully!");
            await fetchProfile(false);
            closeAvatarModal();
        } catch (err) {
            const message =
                err?.message ||
                "Failed to upload avatar. Please try again later.";
            setAvatarError(message);
            showError(message);
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    const {
        artist = {},
        subscription = null,
        services: serviceList = [],
        addons: addonList = [],
    } = profileData || {};

    useEffect(() => {
        if (subscription?.billing_cycle) {
            setRenewBillingCycle(subscription.billing_cycle);
        }
    }, [subscription?.billing_cycle]);

    useEffect(() => {
        if (!artist || !artist.id) return;
        setProfileForm((prev) => ({
            ...prev,
            name: artist.name || "",
            brand_name: artist.brand_name || "",
            timezone: artist.timezone || "",
            tax_percent:
                artist.tax_percent !== undefined && artist.tax_percent !== null
                    ? artist.tax_percent
                    : "",
            address_line1: artist.address_line1 || "",
            address_line2: artist.address_line2 || "",
            city: artist.city || "",
            state: artist.state || "",
            postal_code: artist.postal_code || "",
            country: artist.country || "",
        }));
    }, [artist]);

    const phoneValue = useMemo(() => {
        if (!artist?.phone) return "";
        return `${artist?.isd_code || ""} ${artist.phone}`.trim();
    }, [artist?.isd_code, artist?.phone]);

    const addressValue = useMemo(() => {
        return [
            artist?.address_line1,
            artist?.address_line2,
            artist?.city,
            artist?.state,
            artist?.country,
            artist?.postal_code,
        ]
            .filter(Boolean)
            .join(", ");
    }, [
        artist?.address_line1,
        artist?.address_line2,
        artist?.city,
        artist?.state,
        artist?.country,
        artist?.postal_code,
    ]);

    const contactDetails = [
        { label: "Phone", value: phoneValue || "Not added", icon: Phone },
        { label: "Email", value: artist?.email || "Not added", icon: Mail },
        {
            label: "Address",
            value: addressValue || "Add your business address",
            icon: MapPin,
        },
    ];

    const planName = subscription?.plan?.name || "Starter";
    const subscStatus = subscription?.renewal_status || "trial";
    const currentBillingCycle = subscription?.billing_cycle || "monthly";
    const planPrices = useMemo(
        () => ({
            monthly: formatPlanPrice(subscription?.plan, "monthly"),
            yearly: formatPlanPrice(subscription?.plan, "yearly"),
        }),
        [subscription?.plan]
    );
    const planFeatures = useMemo(() => {
        const plan = subscription?.plan;
        if (!plan) return ["All core tools to manage bookings"];

        const features = (plan.features || plan.PlanFeatures || [])
            .slice()
            .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
            .map((feature) => {
                if (typeof feature === "string") return feature;
                const name =
                    feature.name ||
                    feature.feature_name ||
                    feature.feature_value ||
                    feature.value ||
                    "";
                const value = feature.value ?? feature.feature_value ?? "";
                if (name && value) return `${name}: ${value}`;
                return name || value;
            })
            .filter(Boolean);

        return features.length
            ? features
            : ["All core tools to manage bookings"];
    }, [subscription?.plan]);
    const planDates = useMemo(() => {
        const formatDate = (value) => {
            if (!value) return null;
            const date = new Date(value);
            if (Number.isNaN(date.getTime())) return null;
            return date.toLocaleDateString("en-US", {
                day: "2-digit",
                month: "long",
                year: "numeric",
            });
        };
        const start = formatDate(subscription?.cycle_start_date);
        const end = formatDate(subscription?.cycle_end_date);
        if (!start && !end) return "Plan dates unavailable";
        //return `${start || "—"} - ${end || "—"}`;
        return `${end || "—"}`;
    }, [subscription?.cycle_start_date, subscription?.cycle_end_date]);

    const timezone = artist?.timezone || "Not set";
    const taxRate = artist?.tax_percent ? `${artist.tax_percent}%` : "Not set";
    const avatar = artist?.logo_url || FALLBACK_AVATAR;
    const isEditingService = Boolean(selectedService?.id);
    const isEditingAddon = Boolean(selectedAddon?.id);
    const hasGoogleCalendar = Boolean(subscription?.plan?.google_calendar);
    const googleCalendarConnected = Boolean(artist?.google_calendar_connected);

    const validatePasswordForm = (form) => {
        const errors = {};
        if (!form.newPassword) {
            errors.newPassword = "New password is required";
        } else if (form.newPassword.length < 8) {
            errors.newPassword = "Password must be at least 8 characters";
        }

        if (!form.confirmPassword) {
            errors.confirmPassword = "Please confirm your password";
        } else if (form.confirmPassword !== form.newPassword) {
            errors.confirmPassword = "Passwords do not match";
        }

        return errors;
    };

    const handlePasswordInputChange = (field, value) => {
        const updated = { ...passwordForm, [field]: value };
        setPasswordForm(updated);
        setPasswordErrors(validatePasswordForm(updated));
        setPasswordSuccess("");
    };

    const handlePasswordModalClose = () => {
        setIsPasswordModalOpen(false);
        setPasswordForm({ newPassword: "", confirmPassword: "" });
        setPasswordErrors({});
        setPasswordSuccess("");
        setIsSubmittingPassword(false);
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        const validation = validatePasswordForm(passwordForm);
        setPasswordErrors(validation);
        if (Object.keys(validation).length) return;

        try {
            setIsSubmittingPassword(true);
            const payload = {
                new_password: passwordForm.newPassword,
                confirm_password: passwordForm.confirmPassword,
            };
            const response = await apiRequest(
                API_ENDPOINTS.CHANGE_PASSWORD,
                "POST",
                payload
            );
            setPasswordErrors({});
            setPasswordSuccess(
                response?.message || "Password updated successfully."
            );
            showSuccess(response?.message || "Password updated successfully.");
            handlePasswordModalClose();
        } catch (err) {
            const message = err.message || "Failed to update password.";
            setPasswordErrors({
                form: message,
            });
            setPasswordSuccess("");
            showError(message);
        } finally {
            setIsSubmittingPassword(false);
        }
    };

    const openServiceModal = (service = null) => {
        setSelectedService(service);
        setServiceForm({
            name: service?.name || "",
            description: service?.description || "",
            base_price:
                service?.base_price !== undefined &&
                service?.base_price !== null
                    ? String(service.base_price)
                    : "",
            duration_mins:
                service?.duration_mins !== undefined &&
                service?.duration_mins !== null
                    ? String(service.duration_mins)
                    : "",
            active: service?.active !== false && service?.active !== 0,
        });
        setServiceErrors({});
        setIsServiceModalOpen(true);
    };

    const closeServiceModal = () => {
        setIsServiceModalOpen(false);
        setSelectedService(null);
        setServiceForm({
            name: "",
            description: "",
            base_price: "",
            duration_mins: "",
            active: true,
        });
        setServiceErrors({});
        setIsServiceSaving(false);
    };

    const validateServiceForm = (form) => {
        const errors = {};
        if (!form.name.trim()) errors.name = "Service name is required.";
        if (!form.base_price.toString().trim())
            errors.base_price = "Base price is required.";
        else if (Number(form.base_price) < 0)
            errors.base_price = "Price cannot be negative.";
        if (!form.duration_mins.toString().trim())
            errors.duration_mins = "Duration is required.";
        else if (Number(form.duration_mins) <= 0)
            errors.duration_mins = "Duration must be greater than zero.";
        return errors;
    };

    const handleServiceInputChange = (field, value) => {
        const updated = { ...serviceForm, [field]: value };
        setServiceForm(updated);
        setServiceErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleServiceSubmit = async (event) => {
        event.preventDefault();
        const validation = validateServiceForm(serviceForm);
        setServiceErrors(validation);
        if (Object.keys(validation).length) return;

        try {
            setIsServiceSaving(true);
            const payload = {
                name: serviceForm.name.trim(),
                description: serviceForm.description,
                base_price: Number(serviceForm.base_price),
                duration_mins: Number(serviceForm.duration_mins),
                active: serviceForm.active ? 1 : 0,
            };
            let response;
            if (selectedService?.id) {
                const endpoint = `${API_ENDPOINTS.SERVICE_EDIT}/${selectedService.id}`;
                response = await apiRequest(endpoint, "PUT", payload);
                setProfileData((prev) => {
                    if (!prev) return prev;
                    const services = Array.isArray(prev.services)
                        ? prev.services
                        : [];
                    const updatedServices = services.map((svc) =>
                        svc.id === selectedService.id
                            ? {
                                  ...svc,
                                  ...payload,
                                  active: payload.active,
                                  base_price: payload.base_price,
                                  duration_mins: payload.duration_mins,
                              }
                            : svc
                    );
                    return { ...prev, services: updatedServices };
                });
            } else {
                response = await apiRequest(
                    API_ENDPOINTS.SERVICE_CREATE,
                    "POST",
                    payload
                );
                setProfileData((prev) => {
                    if (!prev) return prev;
                    const services = Array.isArray(prev.services)
                        ? prev.services
                        : [];
                    const created =
                        response?.data || response?.service || response;
                    const newService = {
                        ...payload,
                        ...(created && typeof created === "object"
                            ? created
                            : {}),
                    };
                    return { ...prev, services: [newService, ...services] };
                });
            }
            showSuccess(
                response?.message ||
                    (selectedService?.id
                        ? "Service updated successfully."
                        : "Service created successfully.")
            );
            closeServiceModal();
        } catch (err) {
            const message = err.message || "Failed to save service.";
            setServiceErrors((prev) => ({ ...prev, form: message }));
            showError(message);
        } finally {
            setIsServiceSaving(false);
        }
    };

    const openAddonModal = (addon = null) => {
        setSelectedAddon(addon);
        setAddonForm({
            name: addon?.name || "",
            description: addon?.description || "",
            base_price:
                addon?.base_price !== undefined && addon?.base_price !== null
                    ? String(addon.base_price)
                    : "",
            duration_mins:
                addon?.duration_mins !== undefined &&
                addon?.duration_mins !== null
                    ? String(addon.duration_mins)
                    : "",
            active: addon?.active !== false && addon?.active !== 0,
        });
        setAddonErrors({});
        setIsAddonModalOpen(true);
    };

    const closeAddonModal = () => {
        setIsAddonModalOpen(false);
        setSelectedAddon(null);
        setAddonForm({
            name: "",
            description: "",
            base_price: "",
            duration_mins: "",
            active: true,
        });
        setAddonErrors({});
        setIsAddonSaving(false);
    };

    const validateAddonForm = (form) => {
        const errors = {};
        if (!form.name.trim()) errors.name = "Addon name is required.";
        if (!form.base_price.toString().trim())
            errors.base_price = "Base price is required.";
        else if (Number(form.base_price) < 0)
            errors.base_price = "Price cannot be negative.";
        if (!form.duration_mins.toString().trim())
            errors.duration_mins = "Duration is required.";
        else if (Number(form.duration_mins) <= 0)
            errors.duration_mins = "Duration must be greater than zero.";
        return errors;
    };

    const handleAddonInputChange = (field, value) => {
        const updated = { ...addonForm, [field]: value };
        setAddonForm(updated);
        setAddonErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleAddonSubmit = async (event) => {
        event.preventDefault();
        const validation = validateAddonForm(addonForm);
        setAddonErrors(validation);
        if (Object.keys(validation).length) return;

        try {
            setIsAddonSaving(true);
            const payload = {
                name: addonForm.name.trim(),
                description: addonForm.description,
                base_price: Number(addonForm.base_price),
                duration_mins: Number(addonForm.duration_mins),
                active: addonForm.active ? 1 : 0,
            };
            let response;
            if (selectedAddon?.id) {
                const endpoint = `${API_ENDPOINTS.ADDON_EDIT}/${selectedAddon.id}`;
                response = await apiRequest(endpoint, "PUT", payload);
            } else {
                response = await apiRequest(
                    API_ENDPOINTS.ADDON_CREATE,
                    "POST",
                    payload
                );
            }

            setProfileData((prev) => {
                if (!prev) return prev;
                const addonsFromResponse = response?.addons;
                if (Array.isArray(addonsFromResponse)) {
                    return { ...prev, addons: addonsFromResponse };
                }
                const addons = Array.isArray(prev.addons) ? prev.addons : [];
                if (selectedAddon?.id) {
                    const updatedAddons = addons.map((ad) =>
                        ad.id === selectedAddon.id
                            ? {
                                  ...ad,
                                  ...payload,
                                  active: payload.active,
                                  base_price: payload.base_price,
                                  duration_mins: payload.duration_mins,
                              }
                            : ad
                    );
                    return { ...prev, addons: updatedAddons };
                }
                const created = response?.data || response?.addon || response;
                const newAddon = {
                    ...payload,
                    ...(created && typeof created === "object" ? created : {}),
                };
                return { ...prev, addons: [newAddon, ...addons] };
            });

            showSuccess(
                response?.message ||
                    (selectedAddon?.id
                        ? "Addon updated successfully."
                        : "Addon created successfully.")
            );
            closeAddonModal();
        } catch (err) {
            const message = err.message || "Failed to save addon.";
            setAddonErrors((prev) => ({ ...prev, form: message }));
            showError(message);
        } finally {
            setIsAddonSaving(false);
        }
    };

    const openProfileModal = () => {
        setProfileForm({
            name: artist?.name || "",
            brand_name: artist?.brand_name || "",
            handle: artist?.handle || "",
            timezone: artist?.timezone || "",
            tax_percent:
                artist?.tax_percent !== undefined &&
                artist?.tax_percent !== null
                    ? artist.tax_percent
                    : "",
            address_line1: artist?.address_line1 || "",
            address_line2: artist?.address_line2 || "",
            city: artist?.city || "",
            state: artist?.state || "",
            postal_code: artist?.postal_code || "",
            country: artist?.country || "",
        });
        setProfileErrors({});
        setIsProfileModalOpen(true);
    };

    const closeProfileModal = () => {
        setIsProfileModalOpen(false);
        setIsProfileSaving(false);
        setProfileErrors({});
    };

    const validateProfileForm = (form) => {
        const errors = {};
        if (!form.name.trim()) errors.name = "Name is required.";
        if (form.tax_percent !== "" && Number(form.tax_percent) < 0) {
            errors.tax_percent = "Tax percent must be zero or positive.";
        }
        return errors;
    };

    const handleProfileInputChange = (field, value) => {
        setProfileForm((prev) => ({
            ...prev,
            [field]: value,
        }));
        setProfileErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleProfileSubmit = async (event) => {
        event.preventDefault();
        const validation = validateProfileForm(profileForm);
        setProfileErrors(validation);
        if (Object.keys(validation).length) return;

        try {
            setIsProfileSaving(true);
            const payload = {
                ...profileForm,
                tax_percent:
                    profileForm.tax_percent === "" ||
                    profileForm.tax_percent === null
                        ? null
                        : Number(profileForm.tax_percent),
            };
            const response = await apiRequest(
                API_ENDPOINTS.PROFILE_EDIT,
                "PUT",
                payload
            );
            setProfileData((prev) =>
                prev
                    ? {
                          ...prev,
                          artist: { ...prev.artist, ...payload },
                      }
                    : prev
            );
            showSuccess(response?.message || "Profile updated successfully.");
            closeProfileModal();
        } catch (err) {
            const message = err.message || "Failed to update profile.";
            setProfileErrors((prev) => ({ ...prev, form: message }));
            showError(message);
        } finally {
            setIsProfileSaving(false);
        }
    };

    return (
        <div className={theme}>
            <div className="flex items-center justify-between mb-6">
                <div className="w-full flex justify-between items-center gap-3">
                    <div>
                        <h1 className="text-3xl font-bold mb-1">My Profile</h1>
                        <p className="text-gray-500 text-sm">
                            Details and recent activity
                        </p>
                    </div>
                    <div className="flex flex-wrap justify-between gap-3">
                        <button
                            type="button"
                            onClick={() => setIsPasswordModalOpen(true)}
                            className="flex items-center gap-1 rounded-full border border-fuchsia-300 px-5 py-3 text-xs font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500/60 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                        >
                            <KeySquare size={12} />
                            Change Password
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsProfileModalOpen(true)}
                            className="flex items-center gap-1 rounded-full border border-fuchsia-400 px-6 py-3 text-xs font-semibold text-fuchsia-600 transition hover:bg-fuchsia-50 dark:border-fuchsia-500 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/10"
                        >
                            <SquarePen size={12} />
                            Edit
                        </button>
                    </div>
                </div>
                <div className="text-sm text-gray-500">
                    {loading ? (
                        "Loading profile..."
                    ) : error ? (
                        <span className="text-red-500">{error}</span>
                    ) : null}
                </div>
            </div>

            <div className="">
                <div className="grid gap-6 lg:grid-cols-3">
                    <section className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-col items-center text-center">
                            <div className="group relative mb-6">
                                <div className="absolute inset-0 -z-10 h-64 w-64 rounded-full bg-gradient-to-br from-pink-200 to-orange-200 blur-2xl opacity-80" />
                                <div className="h-64 w-64 rounded-full border-[6px] border-white shadow-lg">
                                    <Image
                                        src={avatar}
                                        alt={artist?.name || "Profile avatar"}
                                        className="h-full w-full rounded-full object-cover"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={openAvatarModal}
                                    className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100"
                                >
                                    Change image
                                </button>
                            </div>
                            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                {artist?.name || "Your Name"}
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {artist?.brand_name || "Add your brand tagline"}
                            </p>
                        </div>

                        <div className="mt-8 space-y-2 border-t border-dashed border-slate-200 pt-3 dark:border-slate-700/60">
                            {contactDetails.map(
                                ({ label, value, icon: Icon }) => (
                                    <div
                                        key={label}
                                        className="flex items-center gap-3 px-4 py-2 text-left backdrop-blur-sm"
                                    >
                                        {/* Icon Wrapper */}
                                        <div className="flex items-center justify-center ">
                                            <div className=" rounded-2xl bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-200 p-2">
                                                <Icon
                                                    className="text-current"
                                                    strokeWidth={2}
                                                />
                                            </div>
                                        </div>

                                        {/* Text */}
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                                {label}
                                            </p>
                                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">
                                                {value}
                                            </p>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    </section>

                    <section className="space-y-6">
                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Plan
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <h3 className="text-3xl font-semibold text-slate-900 dark:text-white">
                                            {planName}
                                        </h3>
                                        <span className="inline-flex items-center rounded-md bg-purple-50 px-2 py-1 text-xs font-medium text-purple-700 inset-ring inset-ring-purple-700/10">
                                            {subscStatus}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Valid until:{" "}
                                        <strong>{planDates}</strong>
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 grid gap-6 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Timezone
                                    </p>
                                    <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                        {timezone}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Tax Rate
                                    </p>
                                    <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                        {taxRate}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Services Offered
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openServiceModal(null)}
                                        className="flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-4 py-1 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                                    >
                                        <Plus size={12} />
                                        New Service
                                    </button>
                                </div>
                            </div>
                            <div className="mt-6 flex flex-wrap gap-3">
                                {serviceList.length ? (
                                    serviceList.map((service) => {
                                        const isActive =
                                            service.active !== false &&
                                            service.active !== 0;
                                        const baseClasses =
                                            "rounded-2xl px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400";
                                        const activeClasses =
                                            "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/10 dark:text-fuchsia-200";
                                        const inactiveClasses =
                                            "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 border border-dashed border-slate-300/70 dark:border-slate-700/70";
                                        return (
                                            <button
                                                type="button"
                                                key={service.id || service.name}
                                                onClick={() =>
                                                    openServiceModal(service)
                                                }
                                                className={`${baseClasses} ${
                                                    isActive
                                                        ? activeClasses
                                                        : inactiveClasses
                                                }`}
                                            >
                                                {service.name ||
                                                    "Untitled Service"}
                                            </button>
                                        );
                                    })
                                ) : (
                                    <span className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                        No services added yet
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Addons
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openAddonModal(null)}
                                        className="flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-1 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                                    >
                                        <Plus size={12} />
                                        New Addon
                                    </button>
                                </div>
                            </div>
                            <div className="mt-6 flex flex-wrap gap-3">
                                {addonList.length ? (
                                    addonList.map((addon) => {
                                        const isActive =
                                            addon.active !== false &&
                                            addon.active !== 0;
                                        const baseClasses =
                                            "rounded-2xl px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400";
                                        const activeClasses =
                                            "bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-200";
                                        const inactiveClasses =
                                            "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 border border-dashed border-slate-300/70 dark:border-slate-700/70";
                                        return (
                                            <button
                                                type="button"
                                                key={addon.id || addon.name}
                                                onClick={() =>
                                                    openAddonModal(addon)
                                                }
                                                className={`${baseClasses} ${
                                                    isActive
                                                        ? activeClasses
                                                        : inactiveClasses
                                                }`}
                                            >
                                                {addon.name || "Untitled Addon"}
                                            </button>
                                        );
                                    })
                                ) : (
                                    <span className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                        No addons configured
                                    </span>
                                )}
                            </div>
                        </div>

                        {hasGoogleCalendar && (
                            <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                                <div className="flex flex-col gap-3 sm:items-center">
                                    <div className="me-auto">
                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            Google Calendar
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            Sync bookings with your Google
                                            Calendar
                                        </p>
                                    </div>
                                    <div className="mx-auto mt-6">
                                        <button
                                            type="button"
                                            onClick={connectGoogleCalendar}
                                            disabled={
                                                isConnectingCalendar ||
                                                googleCalendarConnected
                                            }
                                            className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 dark:shadow-fuchsia-900/50"
                                        >
                                            {googleCalendarConnected ? (
                                                <span className="flex items-center gap-2">
                                                    <CalendarCheck2 size={16} />
                                                    Google Calendar Connected
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-2">
                                                    <ArrowUpRight size={12} />
                                                    {isConnectingCalendar
                                                        ? "Connecting..."
                                                        : "Connect Google Calendar"}
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="space-y-6">
                        <div className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Plan Features
                                    </p>
                                    <h4 className="text-xl font-semibold text-slate-900 dark:text-white">
                                        What&apos;s included in {planName}
                                    </h4>
                                </div>
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                                    {currentBillingCycle === "yearly"
                                        ? "Annual"
                                        : "Monthly"}{" "}
                                    • {planPrices[currentBillingCycle]}
                                </span>
                            </div>
                            <ul className="mt-6 grid gap-3 md:grid-cols-1">
                                {planFeatures.map((feature, idx) => (
                                    <li
                                        key={`plan-feature-${idx}`}
                                        className="flex items-start gap-3 p-1 text-sm text-slate-700 dark:text-slate-200"
                                    >
                                        <Check
                                            size={16}
                                            className="mt-[2px] text-emerald-500"
                                        />
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-6">
                                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={openRenewModal}
                                        disabled={isRenewing}
                                        className="flex items-center gap-1 rounded-full border border-fuchsia-300 px-6 py-2 text-sm font-semibold text-fuchsia-600 shadow-sm shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 dark:shadow-fuchsia-900/50"
                                    >
                                        <ArrowUpRight size={12} />{" "}
                                        {isRenewing
                                            ? "Renewing..."
                                            : "Renew Current Plan"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleUpgradePlanClick}
                                        className="flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                    >
                                        <ArrowUpRight size={12} /> Upgrade Plan
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {isRenewModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
                    <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Renewal
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    Renew your plan
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Choose billing cycle before confirming the
                                    renewal.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeRenewModal}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close renew modal"
                                disabled={isRenewing}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/70">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            Current Plan
                                        </p>
                                        <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                                            {planName}
                                        </h4>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            Cycle ends on{" "}
                                            <strong>{planDates}</strong>
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                                        Billing: {currentBillingCycle}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-10 items-center rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setRenewBillingCycle("monthly")
                                            }
                                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                                renewBillingCycle === "monthly"
                                                    ? "bg-white text-fuchsia-600 shadow-sm ring-1 ring-fuchsia-200 dark:bg-slate-900 dark:text-fuchsia-200 dark:ring-fuchsia-900/50"
                                                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                                            }`}
                                        >
                                            Monthly{" "}
                                            <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                                                {planPrices.monthly}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setRenewBillingCycle("yearly")
                                            }
                                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                                renewBillingCycle === "yearly"
                                                    ? "bg-white text-fuchsia-600 shadow-sm ring-1 ring-fuchsia-200 dark:bg-slate-900 dark:text-fuchsia-200 dark:ring-fuchsia-900/50"
                                                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                                            }`}
                                        >
                                            Annual{" "}
                                            <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                                                {planPrices.yearly}
                                            </span>
                                        </button>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Switch cycle before you renew.
                                    </p>
                                </div>
                                <div className="text-right text-sm text-slate-600 dark:text-slate-300">
                                    {renewBillingCycle === "yearly"
                                        ? "Billed once every year"
                                        : "Billed every month"}
                                </div>
                            </div>

                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Included
                                </p>
                                <ul className="mt-3 grid gap-2 md:grid-cols-2">
                                    {planFeatures.map((feature, idx) => (
                                        <li
                                            key={`renew-feature-${idx}`}
                                            className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                                        >
                                            <Check
                                                size={14}
                                                className="mt-[2px] text-emerald-500"
                                            />
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeRenewModal}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                    disabled={isRenewing}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleRenewPlan}
                                    disabled={isRenewing}
                                    className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 dark:shadow-fuchsia-900/50"
                                >
                                    {isRenewing
                                        ? "Renewing..."
                                        : `Renew (${
                                              renewBillingCycle === "yearly"
                                                  ? "Annual"
                                                  : "Monthly"
                                          })`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isAvatarModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Profile Picture
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    Upload new image
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeAvatarModal}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close avatar upload modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Choose a square image (at least 400x400px) to
                                keep your avatar crisp across the app.
                            </p>
                            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500 transition hover:border-fuchsia-400 hover:text-fuchsia-500 dark:border-slate-700 dark:text-slate-400 dark:hover:border-fuchsia-500">
                                <span className="text-sm font-semibold">
                                    Click to upload
                                </span>
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    PNG, JPG up to 5MB
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarFileChange}
                                    className="hidden"
                                />
                            </label>
                            {avatarPreview && (
                                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-left shadow-inner dark:border-slate-700 dark:bg-slate-900/50">
                                    <Image
                                        src={avatarPreview}
                                        alt="Selected avatar preview"
                                        className="h-16 w-16 rounded-full object-cover"
                                    />
                                    <div>
                                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            {avatarFile?.name ||
                                                "selected-image"}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {(avatarFile?.size
                                                ? `${(
                                                      avatarFile.size / 1024
                                                  ).toFixed(1)} KB`
                                                : "") || ""}
                                        </p>
                                    </div>
                                </div>
                            )}
                            {avatarError && (
                                <p className="text-sm font-semibold text-red-500">
                                    {avatarError}
                                </p>
                            )}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeAvatarModal}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleAvatarUpload}
                                    disabled={isUploadingAvatar}
                                    className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-fuchsia-900/50"
                                >
                                    {isUploadingAvatar
                                        ? "Uploading..."
                                        : "Upload"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isPasswordModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Security
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    Change password
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={handlePasswordModalClose}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close change password modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form
                            onSubmit={handlePasswordSubmit}
                            className="space-y-5"
                        >
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                    New password
                                </label>
                                <input
                                    type="password"
                                    value={passwordForm.newPassword}
                                    onChange={(e) =>
                                        handlePasswordInputChange(
                                            "newPassword",
                                            e.target.value
                                        )
                                    }
                                    className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                        passwordErrors.newPassword
                                            ? "border-red-400"
                                            : "border-slate-200 dark:border-slate-700"
                                    }`}
                                    placeholder="Enter new password"
                                />
                                {passwordErrors.newPassword && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {passwordErrors.newPassword}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                    Confirm password
                                </label>
                                <input
                                    type="password"
                                    value={passwordForm.confirmPassword}
                                    onChange={(e) =>
                                        handlePasswordInputChange(
                                            "confirmPassword",
                                            e.target.value
                                        )
                                    }
                                    className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                        passwordErrors.confirmPassword
                                            ? "border-red-400"
                                            : "border-slate-200 dark:border-slate-700"
                                    }`}
                                    placeholder="Re-enter password"
                                />
                                {passwordErrors.confirmPassword && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {passwordErrors.confirmPassword}
                                    </p>
                                )}
                            </div>
                            {passwordErrors.form && (
                                <p className="text-sm text-red-500">
                                    {passwordErrors.form}
                                </p>
                            )}
                            {passwordSuccess && (
                                <p className="text-sm text-green-600">
                                    {passwordSuccess}
                                </p>
                            )}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handlePasswordModalClose}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmittingPassword}
                                    className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 dark:shadow-fuchsia-900/50"
                                >
                                    {isSubmittingPassword
                                        ? "Saving..."
                                        : "Save password"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isProfileModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                    <div className="w-full max-w-3xl rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Profile
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    Update business details
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeProfileModal}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close profile modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleProfileSubmit}
                            className="space-y-6"
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Name
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.name}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                            profileErrors.name
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="Your full name"
                                    />
                                    {profileErrors.name && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {profileErrors.name}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Brand Name
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.brand_name}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "brand_name",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="Brand Studio"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Tax Percent
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={profileForm.tax_percent}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "tax_percent",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                            profileErrors.tax_percent
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="18"
                                    />
                                    {profileErrors.tax_percent && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {profileErrors.tax_percent}
                                        </p>
                                    )}
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Address Line 1
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.address_line1}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "address_line1",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="Street, Building"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Address Line 2
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.address_line2}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "address_line2",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="Apartment, Suite"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        City
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.city}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "city",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="City"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        State
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.state}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "state",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="State"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Postal Code
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.postal_code}
                                        onChange={(e) =>
                                            handleProfileInputChange(
                                                "postal_code",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        placeholder="Postal code"
                                    />
                                </div>
                            </div>
                            {profileErrors.form && (
                                <p className="text-sm text-red-500">
                                    {profileErrors.form}
                                </p>
                            )}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeProfileModal}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isProfileSaving}
                                    className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:opacity-60 dark:shadow-fuchsia-900/50"
                                >
                                    {isProfileSaving
                                        ? "Saving..."
                                        : "Save profile"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isServiceModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                    <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Service Details
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    {isEditingService
                                        ? selectedService?.name ||
                                          "Edit service"
                                        : "New service"}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeServiceModal}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close service modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleServiceSubmit}
                            className="space-y-5"
                        >
                            <div className="grid gap-5 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Service Name
                                    </label>
                                    <input
                                        type="text"
                                        value={serviceForm.name}
                                        onChange={(e) =>
                                            handleServiceInputChange(
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                            serviceErrors.name
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="Enter service name"
                                    />
                                    {serviceErrors.name && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {serviceErrors.name}
                                        </p>
                                    )}
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Description
                                    </label>
                                    <textarea
                                        value={serviceForm.description}
                                        onChange={(e) =>
                                            handleServiceInputChange(
                                                "description",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                        rows={3}
                                        placeholder="Describe this service"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Base Price
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={serviceForm.base_price}
                                        onChange={(e) =>
                                            handleServiceInputChange(
                                                "base_price",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                            serviceErrors.base_price
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="0.00"
                                        min="0"
                                    />
                                    {serviceErrors.base_price && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {serviceErrors.base_price}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Duration (minutes)
                                    </label>
                                    <input
                                        type="number"
                                        value={serviceForm.duration_mins}
                                        onChange={(e) =>
                                            handleServiceInputChange(
                                                "duration_mins",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:bg-slate-900 ${
                                            serviceErrors.duration_mins
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="60"
                                        min="1"
                                    />
                                    {serviceErrors.duration_mins && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {serviceErrors.duration_mins}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Status
                                    </label>
                                    <select
                                        value={serviceForm.active ? "1" : "0"}
                                        onChange={(e) =>
                                            handleServiceInputChange(
                                                "active",
                                                e.target.value === "1"
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 dark:border-slate-700 dark:bg-slate-900"
                                    >
                                        <option value="1">Active</option>
                                        <option value="0">Inactive</option>
                                    </select>
                                </div>
                            </div>
                            {serviceErrors.form && (
                                <p className="text-sm text-red-500">
                                    {serviceErrors.form}
                                </p>
                            )}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeServiceModal}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isServiceSaving}
                                    className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:opacity-60 dark:shadow-fuchsia-900/50"
                                >
                                    {isServiceSaving
                                        ? "Saving..."
                                        : "Save changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isAddonModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                    <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                    Addon Details
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                    {isEditingAddon
                                        ? selectedAddon?.name || "Edit addon"
                                        : "New addon"}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeAddonModal}
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close addon modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleAddonSubmit}
                            className="space-y-5"
                        >
                            <div className="grid gap-5 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Addon Name
                                    </label>
                                    <input
                                        type="text"
                                        value={addonForm.name}
                                        onChange={(e) =>
                                            handleAddonInputChange(
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:bg-slate-900 ${
                                            addonErrors.name
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="Enter addon name"
                                    />
                                    {addonErrors.name && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {addonErrors.name}
                                        </p>
                                    )}
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Description
                                    </label>
                                    <textarea
                                        value={addonForm.description}
                                        onChange={(e) =>
                                            handleAddonInputChange(
                                                "description",
                                                e.target.value
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:border-slate-700 dark:bg-slate-900"
                                        rows={3}
                                        placeholder="Describe this addon"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Base Price
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={addonForm.base_price}
                                        onChange={(e) =>
                                            handleAddonInputChange(
                                                "base_price",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:bg-slate-900 ${
                                            addonErrors.base_price
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="0.00"
                                        min="0"
                                    />
                                    {addonErrors.base_price && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {addonErrors.base_price}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Duration (minutes)
                                    </label>
                                    <input
                                        type="number"
                                        value={addonForm.duration_mins}
                                        onChange={(e) =>
                                            handleAddonInputChange(
                                                "duration_mins",
                                                e.target.value
                                            )
                                        }
                                        className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:bg-slate-900 ${
                                            addonErrors.duration_mins
                                                ? "border-red-400"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                        placeholder="30"
                                        min="1"
                                    />
                                    {addonErrors.duration_mins && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {addonErrors.duration_mins}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Status
                                    </label>
                                    <select
                                        value={addonForm.active ? "1" : "0"}
                                        onChange={(e) =>
                                            handleAddonInputChange(
                                                "active",
                                                e.target.value === "1"
                                            )
                                        }
                                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:border-slate-700 dark:bg-slate-900"
                                    >
                                        <option value="1">Active</option>
                                        <option value="0">Inactive</option>
                                    </select>
                                </div>
                            </div>
                            {addonErrors.form && (
                                <p className="text-sm text-red-500">
                                    {addonErrors.form}
                                </p>
                            )}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeAddonModal}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isAddonSaving}
                                    className="rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition hover:opacity-90 disabled:opacity-60 dark:shadow-purple-900/50"
                                >
                                    {isAddonSaving
                                        ? "Saving..."
                                        : "Save changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isUpgradeModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 px-4 py-10 backdrop-blur-sm">
                    <div className="relative w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:ring-white/10">
                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
                            <div>
                                <p className="text-xs uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                                    Upgrade Plan
                                </p>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                                    Choose the plan that fits you best
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeUpgradeModal}
                                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                            <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80">
                                <button
                                    type="button"
                                    onClick={() => setBillingPeriod("monthly")}
                                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                        billingPeriod === "monthly"
                                            ? "bg-white text-purple-700 shadow-sm dark:bg-slate-900 dark:text-purple-200"
                                            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                                    }`}
                                >
                                    Monthly
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setBillingPeriod("yearly")}
                                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                        billingPeriod === "yearly"
                                            ? "bg-white text-purple-700 shadow-sm dark:bg-slate-900 dark:text-purple-200"
                                            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                                    }`}
                                >
                                    Annual
                                </button>
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Save more with annual billing
                            </span>
                        </div>

                        <div className="max-h-[70vh] overflow-y-auto px-6 pb-6">
                            {plansLoading && (
                                <p className="py-4 text-sm text-slate-500 dark:text-slate-400">
                                    Loading plans...
                                </p>
                            )}
                            {!plansLoading && (
                                <div className="grid gap-4 md:grid-cols-3">
                                    {displayPlans.map((plan) => (
                                        <div
                                            key={plan.plan_id}
                                            className={`relative flex h-full flex-col rounded-3xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${
                                                plan.highlight
                                                    ? "border-purple-200 bg-gradient-to-br from-purple-50 via-fuchsia-50 to-amber-50 dark:border-purple-900/50 dark:from-purple-900/30 dark:via-slate-900 dark:to-amber-900/10"
                                                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                                            }`}
                                        >
                                            {plan.badge && (
                                                <span className="mb-3 inline-flex w-fit items-center rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-900/40 dark:text-purple-200">
                                                    {plan.badge}
                                                </span>
                                            )}
                                            <div className="flex items-baseline justify-between gap-2">
                                                <div>
                                                    <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                                                        {plan.name}
                                                    </h4>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {plan.blurb}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                                                        {plan.price}
                                                    </div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {billingPeriod ===
                                                        "yearly"
                                                            ? "per year"
                                                            : "per month"}
                                                    </p>
                                                </div>
                                            </div>

                                            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                                                {plan.features.map(
                                                    (feature, idx) => (
                                                        <li
                                                            key={`${plan.plan_id}-feature-${idx}`}
                                                            className="flex items-start gap-2"
                                                        >
                                                            <Check
                                                                size={14}
                                                                className="mt-[2px] text-emerald-500"
                                                            />
                                                            <span>
                                                                {feature}
                                                            </span>
                                                        </li>
                                                    )
                                                )}
                                            </ul>

                                            {(() => {
                                                const isCurrent =
                                                    plan.plan_key ===
                                                    currentPlanKey;
                                                const currentPlan =
                                                    displayPlans.find(
                                                        (p) =>
                                                            p.plan_key ===
                                                            currentPlanKey
                                                    );
                                                const currentPrice =
                                                    currentPlan?.numericPrice ??
                                                    null;
                                                const isDowngrade =
                                                    currentPrice !== null &&
                                                    plan.numericPrice > 0 &&
                                                    plan.numericPrice <
                                                        currentPrice;

                                                if (isCurrent) {
                                                    return (
                                                        <span className="mt-4 inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-300">
                                                            Current plan
                                                        </span>
                                                    );
                                                }

                                                if (isDowngrade) {
                                                    return (
                                                        <span className="mt-4 inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
                                                            Downgrade not
                                                            available
                                                        </span>
                                                    );
                                                }

                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleUpgradePlan(
                                                                plan.plan_key ||
                                                                    plan.plan_id
                                                            )
                                                        }
                                                        disabled={
                                                            upgradeSubmitting ===
                                                            (plan.plan_key ||
                                                                plan.plan_id)
                                                        }
                                                        className="mt-4 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
                                                    >
                                                        {upgradeSubmitting ===
                                                        (plan.plan_key ||
                                                            plan.plan_id)
                                                            ? "Upgrading..."
                                                            : "Upgrade"}
                                                    </button>
                                                );
                                            })()}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
