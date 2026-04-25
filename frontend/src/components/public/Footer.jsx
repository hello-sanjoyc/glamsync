"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

const linkSections = [
    {
        title: "Product",
        items: ["Features", "Pricing"],
    },
    {
        title: "Support",
        items: ["FAQs", "Privacy", "Terms"],
    },
];

export default function Footer() {
    const navRoutes = {
        features: "/?section=features",
        pricing: "/?section=pricing",
        faqs: "/?section=faqs",
        privacy: "/privacy",
        terms: "/terms",
    };

    const loadNavSection = (section) => () => {
        const el = document.getElementById(section.toLowerCase());
        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
        }
    };

    return (
        <footer className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-purple-950 to-fuchsia-900 text-white">
            <div className="pointer-events-none absolute -left-12 top-8 h-40 w-40 rounded-[50%] bg-fuchsia-500/40 blur-[120px]" />
            <div className="pointer-events-none absolute right-0 top-1/3 h-48 w-48 rounded-[45%] bg-purple-400/30 blur-[150px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-0 h-32 rounded-[40%] bg-orange-300/20 blur-3xl" />

            <div className="relative mx-auto w-5/6 px-4 py-16 sm:px-6 lg:px-8">
                <div className="rounded-[32px] border border-white/10 bg-white/10 p-8 shadow-2xl backdrop-blur">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-3">
                            <p className="text-xs uppercase tracking-[0.45em] text-white/70">
                                Ready when you are
                            </p>
                            <h3 className="text-3xl font-semibold leading-tight">
                                Elevate every booking with a studio-grade
                                portal.
                            </h3>
                            <p className="text-white/70">
                                Keep kits pristine, briefs organized, and glam
                                timelines synced just like you do on the login
                                and register experience.
                            </p>
                        </div>
                        <div className="flex flex-row gap-3 sm:flex-row">
                            <Link
                                href="/login"
                                className="inline-flex items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-white"
                            >
                                Sign in
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-500/40 transition hover:opacity-90"
                            >
                                Create account
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="mt-12 grid gap-10 md:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr]">
                    <div>
                        <div className="mb-4 flex items-center space-x-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 text-white shadow-lg shadow-fuchsia-300/40">
                                <Sparkles className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="text-lg font-semibold">
                                    GlamSync
                                </p>
                                <p className="text-xs uppercase tracking-[0.4em] text-white/70">
                                    Artist Portal
                                </p>
                            </div>
                        </div>
                        <p className="text-sm text-white/70">
                            Luxury tooling for makeup artists managing bridal
                            calendars, editorials, and high-touch glam teams.
                        </p>
                    </div>

                    <div></div>

                    {linkSections.map((section) => (
                        <div key={section.title}>
                            <h4 className="text-sm font-semibold uppercase tracking-[0.35em] text-white/60">
                                {section.title}
                            </h4>
                            <ul className="mt-4 space-y-2 text-sm text-white/70">
                                {section.items.map((item) => {
                                    const lower = item.toLowerCase();
                                    const route = navRoutes[lower];

                                    if (route) {
                                        return (
                                            <li key={item}>
                                                <Link
                                                    href={route}
                                                    className="transition hover:text-white"
                                                >
                                                    {item}
                                                </Link>
                                            </li>
                                        );
                                    }

                                    return (
                                        <li key={item}>
                                            <a
                                                className="transition hover:text-white"
                                                href="#"
                                                onClick={loadNavSection(item)}
                                            >
                                                {item}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-8 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                        &copy; {new Date().getFullYear()} GlamSync. All rights
                        reserved.
                    </p>
                    <div className="flex gap-4 text-white/70">
                        <a
                            href="mailto:hello@glamsync.app"
                            className="transition hover:text-white"
                        >
                            hello@glamsync.app
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
