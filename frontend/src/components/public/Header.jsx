"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles, Menu, X } from "lucide-react";
import Image from "next/image";

const navItems = [
    { id: "features", label: "Features" },
    { id: "pricing", label: "Pricing" },
    { id: "faqs", label: "FAQs" },
    { id: "about", label: "About" },
];

export default function Header() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [menuOpen, setMenuOpen] = useState(false);
    const selectedSection = searchParams?.get("section");

    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
            setMenuOpen(false);
        }
    };

    const handleNavAction = (id) => {
        if (pathname === "/") {
            scrollToSection(id);
        } else {
            setMenuOpen(false);
            router.push(`/?section=${id}`);
        }
    };

    useEffect(() => {
        if (!selectedSection || pathname !== "/") return;

        const el = document.getElementById(selectedSection);
        if (!el) return;

        const timer = window.setTimeout(() => {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            router.replace("/", { scroll: false });
        }, 250);

        return () => window.clearTimeout(timer);
    }, [pathname, selectedSection, router]);

    const renderNavItems = (className = "") =>
        navItems.map((item) => (
            <button
                key={item.id}
                onClick={() => handleNavAction(item.id)}
                className={`text-sm font-semibold tracking-wide text-slate-600 transition hover:text-slate-900 ${className}`}
            >
                {item.label}
            </button>
        ));

    return (
        <header className="fixed inset-x-0 top-0 z-50">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-r from-purple-200/70 via-white to-pink-200/60 blur-2xl" />
            <div className="pointer-events-none absolute left-8 top-6 h-20 w-20 rounded-[40%] bg-fuchsia-200/70 blur-3xl" />
            <div className="pointer-events-none absolute right-8 top-10 h-24 w-24 rounded-[45%] bg-amber-100/70 blur-3xl" />

            <div className="relative mx-auto w-5/6 px-4 sm:px-6 lg:px-8 pt-6 pb-4">
                <div className="flex items-center justify-between rounded-[28px] border border-white/50 bg-white/80 px-4 py-3 shadow-2xl backdrop-blur-xl">
                    <div
                        onClick={() => router.push("/")}
                        className="flex cursor-pointer items-center space-x-2"
                    >
                        <div>
                            <p className="text-lg font-semibold text-slate-900">
                                <Image
                                    src="/logo.png"
                                    alt="GlamSync Logo"
                                    width={185}
                                    height={40}
                                />
                            </p>
                        </div>
                    </div>

                    <nav className="hidden items-center space-x-6 md:flex">
                        {renderNavItems("hover:text-purple-600")}
                    </nav>

                    <div className="hidden items-center space-x-3 md:flex">
                        <Link
                            href="/login"
                            className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-purple-300 hover:text-purple-600"
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/register"
                            className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90"
                        >
                            Register
                        </Link>
                    </div>

                    <button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-slate-700 shadow-md backdrop-blur md:hidden"
                    >
                        {menuOpen ? (
                            <X className="h-5 w-5" />
                        ) : (
                            <Menu className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>

            {menuOpen && (
                <div className="md:hidden">
                    <div className="mx-4 rounded-[28px] border border-white/40 bg-white/90 p-6 text-left shadow-2xl backdrop-blur">
                        <div className="space-y-3">
                            {renderNavItems("block w-full text-left")}
                        </div>
                        <div className="mt-6 space-y-3">
                            <Link
                                href="/login"
                                onClick={() => setMenuOpen(false)}
                                className="flex w-full items-center justify-center rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-purple-300 hover:text-purple-600"
                            >
                                Sign In
                            </Link>
                            <Link
                                href="/register"
                                onClick={() => setMenuOpen(false)}
                                className="flex w-full items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90"
                            >
                                Join Waitlist
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
