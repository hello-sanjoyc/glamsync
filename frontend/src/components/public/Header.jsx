"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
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
                className={`text-[16px] font-medium leading-none text-[#e41768] transition hover:text-[#632274] ${className}`}
            >
                {item.label}
            </button>
        ));

    return (
        <header className="fixed inset-x-0 top-0 z-50 border-b border-[#e9b9ad] bg-[#fbf3ed]">
            <div className="mx-auto flex h-[94px] w-full max-w-[1416px] items-center justify-between px-8">
                <button
                    onClick={() => router.push("/")}
                    className="flex items-center"
                    aria-label="Go to home"
                >
                    <Image
                        src="/logo.png"
                        alt="GlamSync Logo"
                        width={185}
                        height={40}
                        priority
                    />
                </button>

                <nav className="hidden items-center gap-[47px] md:flex">
                    {renderNavItems()}
                </nav>

                <div className="hidden items-center gap-[29px] md:flex">
                    <Link
                        href="/login"
                        className="text-[16px] font-medium leading-none text-[#e41768] transition hover:text-[#632274]"
                    >
                        Sign In
                    </Link>
                    <Link
                        href="/register"
                        className="inline-flex h-[52px] items-center gap-2 bg-[#e41768] px-6 text-[16px] font-medium leading-none text-white transition hover:bg-[#632274]"
                    >
                        Register
                        <ArrowUpRight
                            className="h-[17px] w-[17px]"
                            strokeWidth={1.8}
                            style={{ color: "#ffffff" }}
                        />
                    </Link>
                </div>

                <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="inline-flex h-11 w-11 items-center justify-center border border-[#e9b9ad] text-[#410825] md:hidden"
                    aria-label="Toggle menu"
                >
                    {menuOpen ? (
                        <X className="h-5 w-5" />
                    ) : (
                        <Menu className="h-5 w-5" />
                    )}
                </button>
            </div>

            {menuOpen && (
                <div className="border-t border-[#e9b9ad] bg-[#fbf3ed] px-8 py-6 md:hidden">
                    <nav className="space-y-5">
                        {renderNavItems("block w-full text-left")}
                    </nav>
                    <div className="mt-7 flex items-center justify-between gap-5">
                        <Link
                            href="/login"
                            onClick={() => setMenuOpen(false)}
                            className="text-[16px] font-medium leading-none text-[#1c0c14]"
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/register"
                            onClick={() => setMenuOpen(false)}
                            className="inline-flex h-[52px] items-center gap-2 bg-[#410825] px-6 text-[16px] font-medium leading-none text-white"
                        >
                            Join Waitlist
                            <ArrowUpRight
                                className="h-[17px] w-[17px]"
                                strokeWidth={1.8}
                                style={{ color: "#ffffff" }}
                            />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
