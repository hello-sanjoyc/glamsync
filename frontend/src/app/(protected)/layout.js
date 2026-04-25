"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/protected/Navbar";
import Sidebar from "@/components/protected/Sidebar";
import { ThemeContext } from "@/context/ThemeContext";
import { SubscriptionProvider } from "@/context/SubscriptionContext";
import SubscriptionBanner from "@/components/protected/SubscriptionBanner";

export default function ProtectedLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [theme, setTheme] = useState("light");

    useEffect(() => {
        if (theme === "dark") {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
    }, [theme]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            <SubscriptionProvider>
                <div
                    className={`min-h-screen ${
                        theme === "dark" ? "bg-gray-950" : "bg-purple-50"
                    }`}
                >
                    <Navbar
                        onToggleSidebar={toggleSidebar}
                        theme={theme}
                        onToggleTheme={toggleTheme}
                    />

                    <Sidebar isOpen={isSidebarOpen} theme={theme} />

                    {isSidebarOpen && (
                        <div
                            className="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
                            onClick={toggleSidebar}
                        ></div>
                    )}

                    <div className="pt-16 lg:pl-64 transition-all duration-300">
                        <SubscriptionBanner />
                        {children}
                    </div>
                </div>
            </SubscriptionProvider>
        </ThemeContext.Provider>
    );
}
