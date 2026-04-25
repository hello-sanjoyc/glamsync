"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Star } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";

const fallbackPlans = [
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

const formatPlanPrice = (plan, billingPeriod) => {
    const currency = (plan?.currency || "").toUpperCase();
    const price =
        billingPeriod === "yearly"
            ? Number(plan?.price_yearly ?? plan?.price_monthly ?? 0)
            : Number(plan?.price_monthly ?? plan?.price_yearly ?? 0);
    if (!price) return plan?.price || "—";
    const currencySymbol =
        currency === "INR" ? "₹" : currency === "USD" ? "$" : currency || "₹";
    return `${currencySymbol}${price}`;
};

export default function Pricing() {
    const [planData, setPlanData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [billingPeriod, setBillingPeriod] = useState("monthly");

    useEffect(() => {
        const loadPlans = async () => {
            setLoading(true);
            try {
                const resp = await apiRequest(
                    API_ENDPOINTS.PLAN_FEATURES,
                    "GET"
                );
                const data = Array.isArray(resp?.data) ? resp.data : [];
                setPlanData(data);
            } catch (err) {
                // Keep fallback plans if API fails
                console.warn("Failed to load plans", err?.message);
                setPlanData([]);
            } finally {
                setLoading(false);
            }
        };

        loadPlans();
    }, []);

    const plans = useMemo(() => {
        const hasLivePlans = planData.length > 0;
        const basePlans = hasLivePlans
            ? [...planData].sort(
                  (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999)
              )
            : [...fallbackPlans];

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

            return {
                plan_id: planId,
                name: plan.name || `Plan ${idx + 1}`,
                price: formatPlanPrice(plan, billingPeriod),
                badge:
                    plan.badge ||
                    fallbackPlans[idx]?.badge ||
                    (idx === highlightIndex ? "Most loved" : "Popular choice"),
                blurb:
                    plan.description ||
                    plan.blurb ||
                    `Everything you need in ${plan.name || "this plan"}.`,
                highlight: hasLivePlans
                    ? idx === highlightIndex
                    : plan.highlight ?? idx === highlightIndex,
                features: features.length ? features : ["Curated features"],
                currency: plan.currency,
                price_monthly: plan.price_monthly,
                price_yearly: plan.price_yearly,
            };
        });
    }, [planData, billingPeriod]);

    return (
        <section
            id="pricing"
            className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-purple-950 to-fuchsia-900 text-white"
        >
            <div className="pointer-events-none absolute left-6 top-10 h-64 w-64 rounded-[45%] bg-fuchsia-500/40 blur-[120px]" />
            <div className="pointer-events-none absolute right-0 top-24 h-80 w-80 rounded-[40%] bg-purple-400/30 blur-[160px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-0 h-60 rounded-[45%] bg-amber-300/20 blur-3xl" />

            <div className="relative mx-auto w-5/6 px-4 py-28 sm:px-6 lg:px-8">
                <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.45em] text-white/70">
                        Plans for every glam stage
                    </p>
                    <h2 className="mt-4 text-4xl font-semibold">
                        No commission. No hidden fees. Just studio-grade tools.
                    </h2>
                    <p className="mt-3 text-base text-white/70">
                        Save 20% with annual billing and keep the same glow you
                        feel on the login/register pages.
                    </p>
                    {loading && (
                        <p className="mt-2 text-xs text-white/60">
                            Loading live plans…
                        </p>
                    )}
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <div className="inline-flex rounded-full border border-white/30 bg-white/10 p-1">
                            <button
                                type="button"
                                onClick={() => setBillingPeriod("monthly")}
                                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                    billingPeriod === "monthly"
                                        ? "bg-white text-purple-700"
                                        : "text-white/80 hover:text-white"
                                }`}
                            >
                                Monthly
                            </button>
                            <button
                                type="button"
                                onClick={() => setBillingPeriod("yearly")}
                                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                    billingPeriod === "yearly"
                                        ? "bg-white text-purple-700"
                                        : "text-white/80 hover:text-white"
                                }`}
                            >
                                Annual
                            </button>
                        </div>
                        <span className="text-xs text-white/70">
                            Save more with annual billing
                        </span>
                    </div>
                </div>

                <div className="mt-12 grid gap-6 lg:grid-cols-3">
                    {plans.map((plan) => (
                        <div
                            key={plan.plan_id || plan.name}
                            className={`relative rounded-[32px] border border-white/20 p-6 text-left shadow-2xl backdrop-blur ${
                                plan.highlight
                                    ? "bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 text-white"
                                    : "bg-white/10 text-white"
                            }`}
                        >
                            <div className="grid h-180 grid-cols-1 content-between gap-4">
                                <div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.4em] text-white/70">
                                                {plan.badge}
                                            </p>
                                            <h3 className="mt-3 text-3xl font-semibold">
                                                {plan.name}
                                            </h3>
                                        </div>
                                        {plan.highlight && (
                                            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em]">
                                                Featured
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-3 text-sm text-white/80">
                                        {plan.blurb}
                                    </p>
                                    <div className="mt-6 flex items-baseline gap-2">
                                        <span className="text-4xl font-semibold">
                                            {plan.price}
                                        </span>
                                        <span className="text-sm text-white/70">
                                            {billingPeriod === "yearly"
                                                ? "/year"
                                                : "/month"}
                                        </span>
                                    </div>

                                    <ul className="mt-6 space-y-3 text-sm">
                                        {plan.features.map((feature) => {
                                            const isExcluded =
                                                /not included/i.test(
                                                    String(feature || "")
                                                );
                                            return (
                                                <li
                                                    key={feature}
                                                    className={`flex items-center gap-3 ${
                                                        isExcluded
                                                            ? "text-white/30"
                                                            : "text-white/90"
                                                    }`}
                                                >
                                                    <span className="flex h-6 w-6 items-center justify-center">
                                                        <Star className="h-4 w-4" />
                                                    </span>
                                                    <span>{feature}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                <div className="mt-6">
                                    <Link
                                        href={{
                                            pathname: "/register",
                                            query: {
                                                plan_id: plan.plan_id,
                                                billing_cycle: "monthly",
                                            },
                                        }}
                                        className={`mt-4 flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition ${
                                            plan.highlight
                                                ? "bg-white text-purple-600 hover:bg-purple-50"
                                                : "bg-white/10 text-white hover:bg-white/20"
                                        }`}
                                    >
                                        Get started
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-16 flex flex-col items-center gap-4 rounded-[32px] border border-white/20 bg-white/10 p-6 text-center shadow-2xl backdrop-blur sm:flex-row sm:justify-between">
                    <div>
                        <p className="text-xs uppercase tracking-[0.4em] text-white/70">
                            Need enterprise?
                        </p>
                        <p className="text-base text-white/80">
                            Talk to us about multi-brand suites, compliance, and
                            concierge onboarding.
                        </p>
                    </div>
                    <Link
                        href="mailto:hello@beautical.studio"
                        className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-500/40 transition hover:opacity-90"
                    >
                        Contact sales
                    </Link>
                </div>
            </div>
        </section>
    );
}
