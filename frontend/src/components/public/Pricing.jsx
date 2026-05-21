"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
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
                    "GET",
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
                  (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999),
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
                    : (plan.highlight ?? idx === highlightIndex),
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
            className="overflow-hidden bg-[#f9ded3] text-[#632274]"
        >
            <div className="mx-auto w-full max-w-[1416px] px-8 py-24 lg:py-[104px]">
                <div className="text-center">
                    <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-[#8a3c64]">
                        Plans for every glam stage
                    </p>
                    <h2 className="mx-auto mt-7 max-w-[780px] font-serif text-[48px] font-normal leading-[1.06] tracking-[-0.035em] text-[#632274] sm:text-[57px]">
                        No commission. No hidden fees. Just studio-grade tools.
                    </h2>
                    <p className="mx-auto mt-8 max-w-[790px] text-[18px] font-medium leading-[1.55] text-[#8a3c64]">
                        Save 20% with annual billing and keep the same glow you
                        feel on the login/register pages.
                    </p>
                    {loading && (
                        <p className="mt-2 text-xs text-[#8a3c64]">
                            Loading live plans…
                        </p>
                    )}
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <div className="inline-flex border border-[#efb7a7] bg-[#fbf3ed] p-1">
                            <button
                                type="button"
                                onClick={() => setBillingPeriod("monthly")}
                                className={`px-5 py-2 text-sm font-semibold transition ${
                                    billingPeriod === "monthly"
                                        ? "bg-[#410825] text-white"
                                        : "text-[#8a3c64] hover:text-[#410825]"
                                }`}
                            >
                                Monthly
                            </button>
                            <button
                                type="button"
                                onClick={() => setBillingPeriod("yearly")}
                                className={`px-5 py-2 text-sm font-semibold transition ${
                                    billingPeriod === "yearly"
                                        ? "bg-[#410825] text-white"
                                        : "text-[#8a3c64] hover:text-[#410825]"
                                }`}
                            >
                                Annual
                            </button>
                        </div>
                        <span className="text-xs font-medium text-[#8a3c64]">
                            Save more with annual billing
                        </span>
                    </div>
                </div>

                <div className="mt-[72px] grid border border-[#efb7a7] bg-[#fbf3ed] lg:grid-cols-3">
                    {plans.map((plan) => (
                        <div
                            key={plan.plan_id || plan.name}
                            className={`relative min-h-[540px] p-10 text-left lg:p-[46px] ${
                                plan.highlight
                                    ? "bg-[#410825] text-white"
                                    : "bg-[#fbf3ed] text-[#632274]"
                            }`}
                        >
                            <div className="grid h-full min-h-[448px] grid-cols-1 content-between gap-10">
                                <div>
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <p
                                                className={`text-[11px] font-semibold uppercase tracking-[0.32em] ${
                                                    plan.highlight
                                                        ? "text-white/70"
                                                        : "text-[#8a3c64]"
                                                }`}
                                            >
                                                {plan.badge}
                                            </p>
                                            <h3 className="mt-4 font-serif text-[31px] font-normal leading-none tracking-[-0.02em]">
                                                {plan.name}
                                            </h3>
                                        </div>
                                        {plan.highlight && (
                                            <span className="bg-[#e51669] px-4 py-2 text-[11px] font-semibold uppercase leading-none tracking-[0.2em] text-white">
                                                Featured
                                            </span>
                                        )}
                                    </div>
                                    <p
                                        className={`mt-5 text-[15px] font-medium leading-[1.45] ${
                                            plan.highlight
                                                ? "text-white/70"
                                                : "text-[#8a3c64]"
                                        }`}
                                    >
                                        {plan.blurb}
                                    </p>
                                    <div className="mt-12 flex items-baseline gap-3">
                                        <span className="font-serif text-[54px] font-normal leading-none tracking-[-0.04em]">
                                            {plan.price}
                                        </span>
                                        <span
                                            className={`text-[14px] font-medium ${
                                                plan.highlight
                                                    ? "text-white/70"
                                                    : "text-[#8a3c64]"
                                            }`}
                                        >
                                            {billingPeriod === "yearly"
                                                ? "/year"
                                                : "/month"}
                                        </span>
                                    </div>

                                    <ul className="mt-9 space-y-4 text-[14px]">
                                        {plan.features.map((feature) => {
                                            const isExcluded =
                                                /not included/i.test(
                                                    String(feature || ""),
                                                );
                                            return (
                                                <li
                                                    key={feature}
                                                    className={`flex items-center gap-3 ${
                                                        isExcluded
                                                            ? plan.highlight
                                                                ? "text-white/30"
                                                                : "text-[#8a3c64]/40"
                                                            : plan.highlight
                                                              ? "text-white/85"
                                                              : "text-[#3a2130]"
                                                    }`}
                                                >
                                                    <span className="flex h-5 w-5 items-center justify-center">
                                                        <Check
                                                            className="h-4 w-4"
                                                            strokeWidth={1.8}
                                                            style={{
                                                                color: plan.highlight
                                                                    ? "#ffffff"
                                                                    : "#e51669",
                                                            }}
                                                        />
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
                                                billing_cycle: billingPeriod,
                                            },
                                        }}
                                        className={`flex h-[52px] w-full items-center justify-center px-6 text-[15px] font-semibold transition ${
                                            plan.highlight
                                                ? "bg-[#e51669] text-white hover:bg-[#cf125c]"
                                                : "bg-[#410825] text-white hover:bg-[#35061f]"
                                        }`}
                                    >
                                        Get started
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-10 flex flex-col items-center gap-4 border border-[#efb7a7] bg-[#fbf3ed] p-6 text-left sm:flex-row sm:justify-between">
                    <div>
                        <p className="text-lg font-bold uppercase tracking-[0.34em] text-[#8a3c64]">
                            Need enterprise?
                        </p>
                        <p className="mt-2 text-base font-medium text-[#8a3c64]">
                            Talk to us about multi-brand suites, compliance, and
                            concierge onboarding.
                        </p>
                    </div>
                    <Link
                        href="mailto:hello@glamsync.app"
                        className="bg-[#410825] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#35061f]"
                    >
                        Contact sales
                    </Link>
                </div>
            </div>
        </section>
    );
}
