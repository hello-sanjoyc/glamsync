"use client";

import Image from "next/image";
import Link from "next/link";

const linkSections = [
    {
        title: "Product",
        items: ["Features", "Pricing", "FAQs"],
    },
    {
        title: "Support",
        items: ["Privacy", "Terms"],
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
        <footer className="overflow-hidden bg-[#fbf3ed] text-[#632274]">
            <div className="mx-auto w-full max-w-[1416px] px-8 pt-20 py-5">
                <div className="grid gap-14 lg:grid-cols-[1.25fr_2fr]">
                    <div>
                        <Link
                            href="/"
                            className="font-serif text-[88px] font-normal leading-none tracking-[-0.06em] text-[#632274] sm:text-[64px]"
                        >
                            <Image
                                src="/logo.png"
                                alt="GlamSync Logo"
                                width={185}
                                height={40}
                                priority
                            />
                        </Link>
                        <p className="mt-9 max-w-[500px] text-[20px] font-medium leading-[1.45] text-[#8a3c64]">
                            The quiet operating system for makeup artists who
                            take their craft — and their business — seriously.
                        </p>
                    </div>

                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:justify-items-end">
                        {linkSections.map((section) => (
                            <div key={section.title}>
                                <ul className="mt-8 space-y-6 text-[18px] font-medium text-[#8a3c64]">
                                    {section.items.map((item) => {
                                        const lower = item.toLowerCase();
                                        const route = navRoutes[lower];

                                        return (
                                            <li key={item}>
                                                {route ? (
                                                    <Link
                                                        href={route}
                                                        className="transition hover:text-[#410825]"
                                                    >
                                                        {item}
                                                    </Link>
                                                ) : (
                                                    <a
                                                        className="transition hover:text-[#410825]"
                                                        href="#"
                                                        onClick={loadNavSection(
                                                            item,
                                                        )}
                                                    >
                                                        {item}
                                                    </a>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-20 border-t border-[#efb7a7] pt-5">
                    <div className="flex flex-col gap-8 text-[14px] font-semibold text-[#8a3c64] sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            &copy; {new Date().getFullYear()} GlamSync. All
                            rights reserved.
                        </p>
                        <a
                            href="mailto:hello@glamsync.app"
                            className="transition hover:text-[#410825]"
                        >
                            hello@glamsync.app
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
