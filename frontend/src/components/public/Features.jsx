"use client";
import { useState } from "react";
import { AlarmClock, ServerOffIcon, Headset } from "lucide-react";

const featureTabs = {
    services: {
        label: "Services",
        title: "Customizable makeup services for every client",
        desc: "From bridal glam to photoshoots and masterclasses — tailor every prep note, timing, and assistant checklist so your day stays perfectly choreographed.",
        img: "multi-services.jpg",
        stat: "12 services templated",
    },
    booking: {
        label: "Bookings",
        title: "Schedule your makeup session in under a minute",
        desc: "Glide through bookings with kit-ready timelines, synced team reminders, and luxe confirmations that wow your clients before they sit in the chair.",
        img: "appointment-booking.jpg",
        stat: "1-min booking flow",
    },
    reminders: {
        label: "Reminders",
        title: "Smart nudges across SMS and email",
        desc: "Automated reminders keep clients punctual, while assistants see kit readiness prompts so every tool feels freshly prepped.",
        img: "reminder-notification.jpg",
        stat: "98% show rate",
    },
    invoices: {
        label: "Invoices",
        title: "One-click luxe billing",
        desc: "Send branded invoices with stored palettes, deposit requests, and pro receipts that match the polish of your glam.",
        img: "invoice-management.jpg",
        stat: "<60 sec send",
    },
    payments: {
        label: "Payments",
        title: "Seamless payments for every booking",
        desc: "Accept deposits, settle balances, and reconcile product upcharges in a portal that keeps finance as dreamy as your artistry.",
        img: "payment-processing.jpg",
        stat: "Global methods",
    },
};

const supportItems = [
    {
        title: "5 minute setup",
        copy: "Launch a studio-ready workspace with guided prompts that mirror the login/register glow.",
        icon: AlarmClock,
        accent: "from-purple-100 via-white to-fuchsia-50",
    },
    {
        title: "No tech skills",
        copy: "If you can blend, you can onboard. Every workflow is drag-and-drop simple.",
        icon: ServerOffIcon,
        accent: "from-rose-100 via-white to-amber-50",
    },
    {
        title: "Call & email concierge",
        copy: "Product specialists reply within hours with kit-safe answers and walkthroughs.",
        icon: Headset,
        accent: "from-indigo-100 via-white to-sky-50",
    },
];

export default function Features() {
    const [activeFeature, setActiveFeature] = useState("services");
    const feature = featureTabs[activeFeature];

    return (
        <section
            id="features"
            className="relative overflow-hidden bg-gradient-to-br from-purple-50 via-white to-rose-50"
        >
            <div className="pointer-events-none absolute left-4 top-10 h-72 w-72 rounded-[45%] bg-gradient-to-br from-purple-200 via-fuchsia-100 to-white opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-20 h-80 w-80 rounded-[40%] bg-gradient-to-br from-amber-100 via-white to-pink-100 opacity-70 blur-[150px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-10 hidden h-64 rounded-[45%] bg-gradient-to-br from-sky-100 via-white to-purple-100 opacity-70 blur-[120px] lg:block" />

            <div className="relative mx-auto w-5/6 px-4 py-28 sm:px-6 lg:px-8">
                <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.45em] text-slate-400">
                        Suite of lux tools
                    </p>
                    <h2 className="mt-4 text-4xl font-semibold text-slate-900">
                        Orchestrate every booking with studio-grade control.
                    </h2>
                    <p className="mt-3 text-base text-slate-500">
                        Sections feel like the login/register experience –
                        dreamy gradients, glass layers, and purposeful stats.
                    </p>
                </div>

                <div className="mt-14 flex flex-wrap justify-center gap-3 ">
                    {Object.entries(featureTabs).map(([key, value]) => (
                        <button
                            key={key}
                            onClick={() => setActiveFeature(key)}
                            className={`rounded-full px-5 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400 ${
                                activeFeature === key
                                    ? "bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white shadow-md shadow-fuchsia-200"
                                    : "bg-white/70 text-slate-600 hover:text-purple-600"
                            }`}
                        >
                            {value.label}
                        </button>
                    ))}
                </div>

                <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 p-6 text-white shadow-2xl">
                        <div className="space-y-4">
                            <p className="text-xs uppercase tracking-[0.35em] text-white/70">
                                {feature.label}
                            </p>
                            <h3 className="text-3xl font-semibold leading-snug">
                                {feature.title}
                            </h3>
                            <p className="text-white/80">{feature.desc}</p>
                            <div className="flex items-center gap-3 rounded-3xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-white/80">
                                <span className="inline-flex h-2 w-2 rounded-full bg-white" />
                                {feature.stat}
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[32px] bg-gradient-to-r from-purple-200/40 via-rose-100/40 to-amber-100/40 blur-2xl" />
                        <div className="rounded-[32px] border border-white/70 bg-white/90 p-6 shadow-2xl backdrop-blur">
                            <div className="overflow-hidden rounded-[28px]">
                                <img
                                    src={`/${feature.img}`}
                                    alt={feature.title}
                                    className="w-full rounded-[28px] object-cover shadow-xl"
                                />
                            </div>
                            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                {[
                                    "Timeline sync",
                                    "Assistant roles",
                                    "Product pull list",
                                    "Client preview",
                                ].map((item) => (
                                    <div
                                        key={item}
                                        className="rounded-3xl border border-slate-200/70 bg-white/80 px-4 py-3 text-sm font-medium text-slate-600 shadow-sm"
                                    >
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-20 text-center">
                    <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                        Effortless setup
                    </p>
                    <h3 className="mt-4 text-3xl font-semibold text-slate-900">
                        Backstage support that never sleeps.
                    </h3>
                </div>

                <div className="mt-12 grid gap-6 md:grid-cols-3">
                    {supportItems.map(({ title, copy, icon: Icon, accent }) => (
                        <div
                            key={title}
                            className="rounded-[28px] border border-white/40 bg-white/80 p-6 text-left shadow-xl backdrop-blur"
                        >
                            <div
                                className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-slate-800 shadow-md shadow-white/40`}
                            >
                                <Icon className="h-6 w-6" />
                            </div>
                            <h4 className="mt-6 text-lg font-semibold text-slate-900">
                                {title}
                            </h4>
                            <p className="mt-2 text-sm text-slate-600">
                                {copy}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
