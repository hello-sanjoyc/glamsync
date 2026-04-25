"use client";
import * as Icons from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

export default function Sidebar({ isOpen, theme }) {
    const [activeMenu, setActiveMenu] = useState(null);
    const [isClient, setIsClient] = useState(false);
    const isDark = theme === "dark";

    useEffect(() => {
        setIsClient(true);
    }, []);

    // Load last opened section from localStorage
    useEffect(() => {
        if (!isClient) return;
        const savedMenu = localStorage.getItem("activeMenu");
        if (savedMenu) setActiveMenu(savedMenu);
    }, [isClient]);

    // Save the currently active section
    useEffect(() => {
        if (!isClient) return;
        if (activeMenu) {
            localStorage.setItem("activeMenu", activeMenu);
        } else {
            localStorage.removeItem("activeMenu");
        }
    }, [activeMenu, isClient]);

    const toggleMenu = (menuName) => {
        setActiveMenu((prev) => (prev === menuName ? null : menuName));
    };

    if (!isClient) return null;

    return (
        <aside
            className={`fixed top-0 left-0 z-40 h-screen transition-transform duration-300 ${
                isOpen ? "translate-x-0" : "-translate-x-full"
            } lg:translate-x-0 ${
                isDark
                    ? "bg-gray-900 border-gray-700"
                    : "bg-purple-100 border-purple-200"
            } border-r w-64`}
        >
            <div className="h-full px-3 py-4 overflow-y-auto">
                {/* Header */}
                <div
                    className={`flex items-center justify-center mb-8 pt-2 pb-4 ${
                        isDark ? "text-white" : "text-gray-800"
                    }`}
                >
                    <h1 className="text-2xl font-bold">
                        <Image
                            src="/logo.png"
                            alt="GlamSync Logo"
                            width={185}
                            height={40}
                        />
                    </h1>
                </div>

                <ul className="space-y-2">
                    {/* Dashboard */}
                    <li>
                        <Link
                            href="/dashboard"
                            className={`flex items-center p-3 rounded-lg group transition-colors ${
                                isDark
                                    ? "text-white hover:bg-gray-800"
                                    : "text-gray-700 hover:bg-purple-300"
                            }`}
                        >
                            <Icons.Group className="w-5 h-5 flex-shrink-0" />
                            <span className="ml-3 font-medium">Dashboard</span>
                        </Link>
                    </li>

                    <li>
                        <Link
                            href="/clients"
                            className={`flex items-center p-3 rounded-lg group transition-colors ${
                                isDark
                                    ? "text-white hover:bg-gray-800"
                                    : "text-gray-700 hover:bg-purple-300"
                            }`}
                        >
                            <Icons.Users className="w-5 h-5 flex-shrink-0" />
                            <span className="ml-3 font-medium">Clients</span>
                        </Link>
                    </li>

                    {/* Accordion sections */}
                    <SidebarGroup
                        icon="Calendar"
                        label="Appointments"
                        menuName="appointments"
                        activeMenu={activeMenu}
                        toggleMenu={toggleMenu}
                        isDark={isDark}
                        items={[
                            {
                                href: "/appointments/upcoming",
                                label: "Upcoming",
                            },
                            {
                                href: "/appointments/completed",
                                label: "Completed",
                            },
                        ]}
                    />

                    {/* <SidebarGroup
                        icon="CreditCard"
                        label="Payments"
                        menuName="payments"
                        activeMenu={activeMenu}
                        toggleMenu={toggleMenu}
                        isDark={isDark}
                        items={[
                        { href: "/payments/received", label: "Received" },
                        { href: "/payments/pending", label: "Pending" },
                        ]}
                    /> */}

                    <li>
                        <Link
                            href="/enquiries"
                            className={`flex items-center p-3 rounded-lg group transition-colors ${
                                isDark
                                    ? "text-white hover:bg-gray-800"
                                    : "text-gray-700 hover:bg-purple-300"
                            }`}
                        >
                            <Icons.PhoneIncoming className="w-5 h-5 flex-shrink-0" />
                            <span className="ml-3 font-medium">Enquiries</span>
                        </Link>
                    </li>

                    <li>
                        <Link
                            href="/reports"
                            className={`flex items-center p-3 rounded-lg group transition-colors ${
                                isDark
                                    ? "text-white hover:bg-gray-800"
                                    : "text-gray-700 hover:bg-purple-300"
                            }`}
                        >
                            <Icons.BarChart3 className="w-5 h-5 flex-shrink-0" />
                            <span className="ml-3 font-medium">Reports</span>
                        </Link>
                    </li>

                    {/* <SidebarGroup
                        icon="BarChart3"
                        label="Reports"
                        menuName="reports"
                        activeMenu={activeMenu}
                        toggleMenu={toggleMenu}
                        isDark={isDark}
                        items={[
                            {
                                href: "/reports/appointments",
                                label: "Appointments",
                            },
                            { href: "/reports/payments", label: "Payments" },
                            { href: "/reports/analytics", label: "Analytics" },
                        ]}
                    /> */}
                </ul>
            </div>
        </aside>
    );
}

/* Reusable collapsible group component */
function SidebarGroup({
    icon,
    label,
    menuName,
    activeMenu,
    toggleMenu,
    isDark,
    items,
}) {
    const isOpen = activeMenu === menuName;
    const LucideIcon = Icons[icon] || Icons.FileText;

    return (
        <li>
            <button
                onClick={() => toggleMenu(menuName)}
                className={`flex items-center justify-between w-full p-3 rounded-lg group transition-colors ${
                    isDark
                        ? "text-white hover:bg-gray-800"
                        : "text-gray-700 hover:bg-purple-300"
                }`}
            >
                <div className="flex items-center">
                    <LucideIcon className="w-5 h-5 flex-shrink-0" />
                    <span className="ml-3 font-medium">{label}</span>
                </div>
                <Icons.ChevronRight
                    className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? "rotate-90" : ""
                    }`}
                />
            </button>

            <ul
                className={`pl-11 mt-2 space-y-2 transition-all duration-300 ${
                    isOpen
                        ? "max-h-96 opacity-100"
                        : "max-h-0 opacity-0 overflow-hidden"
                }`}
            >
                {items.map(({ href, label }) => (
                    <li key={href}>
                        <Link
                            href={href}
                            className={`flex items-center p-2 rounded-lg transition-colors ${
                                isDark
                                    ? "text-white hover:bg-gray-800"
                                    : "text-gray-700 hover:bg-purple-300"
                            }`}
                        >
                            <Icons.Squircle className="w-3 h-3 flex-shrink-0 font-bold" />
                            <span className="ml-3 font-medium">{label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </li>
    );
}
