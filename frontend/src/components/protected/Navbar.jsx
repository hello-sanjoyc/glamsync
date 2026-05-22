import { Menu, Sun, Moon, User, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import Link from "next/link";

export default function Topbar({ onToggleSidebar, theme, onToggleTheme }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const profileRef = useRef(null);
    const notificationRef = useRef(null);
    const [artistName, setArtistName] = useState("");
    const [planName, setPlanName] = useState("");
    const [artistLogo, setArtistLogo] = useState("");

    const isDark = theme === "dark";
    const router = useRouter();

    useEffect(() => {
        function handleClickOutside(event) {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setIsProfileOpen(false);
            }
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setIsNotificationOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const storedName = localStorage.getItem("authName") || "";
        const storedPlan = localStorage.getItem("authPlan") || "";
        const storedLogo = localStorage.getItem("authLogo") || "";
        setArtistName(storedName);
        setPlanName(storedPlan);
        setArtistLogo(storedLogo);
    }, []);

    const handleLogout = async (e) => {
        e.preventDefault();
        try {
            await apiRequest(API_ENDPOINTS.LOGOUT, "POST");
        } catch (_) {
            // ignore errors and proceed with local logout
        } finally {
            if (typeof window !== "undefined") {
                localStorage.removeItem("authToken");
                localStorage.removeItem("refreshToken");
                localStorage.removeItem("authName");
                localStorage.removeItem("authEmail");
                localStorage.removeItem("authLogo");
                localStorage.removeItem("authPlan");
            }
            setIsProfileOpen(false);
            router.push("/login");
        }
    };

    return (
        <header
            className={`fixed top-0 z-30 w-full border-b ${
                isDark
                    ? "bg-gray-900 border-gray-700"
                    : "bg-[#fbf3ed] border-[#e9b9ad]"
            }`}
        >
            <div className="px-3 py-3 lg:px-5 lg:pl-3">
                <div className="flex items-center justify-between">
                    {/* Sidebar toggle buttons */}
                    <div className="flex items-center">
                        <button
                            onClick={onToggleSidebar}
                            className={`inline-flex items-center p-2 text-sm rounded-lg lg:hidden focus:outline-none focus:ring-2 ${
                                isDark
                                    ? "text-gray-400 hover:bg-gray-800 focus:ring-gray-600"
                                    : "text-[#632274] hover:bg-[#f6e7df] focus:ring-[#efb7a7]"
                            }`}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <button
                            onClick={onToggleSidebar}
                            className={`hidden lg:inline-flex items-center p-2 text-sm rounded-lg focus:outline-none focus:ring-2 ${
                                isDark
                                    ? "text-gray-400 hover:bg-gray-800 focus:ring-gray-600"
                                    : "text-[#632274] hover:bg-[#f6e7df] focus:ring-[#efb7a7]"
                            }`}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Right-side icons */}
                    <div className="flex items-center space-x-3">
                        {/* Theme toggle */}
                        <button
                            onClick={onToggleTheme}
                            className={`p-2 rounded-lg transition-colors ${
                                isDark
                                    ? "text-gray-300 hover:bg-gray-700"
                                    : "text-[#e51669] hover:bg-[#f6e7df]"
                            }`}
                        >
                            {isDark ? (
                                <Sun className="w-5 h-5" />
                            ) : (
                                <Moon className="w-5 h-5" />
                            )}
                        </button>

                        {/* Notifications */}
                        {/*     <div className="relative" ref={notificationRef}>
                            <button
                                onClick={() =>
                                    setIsNotificationOpen(!isNotificationOpen)
                                }
                                className={`relative p-2 rounded-lg transition-colors ${
                                    isDark
                                        ? "text-gray-300 hover:bg-gray-700"
                                        : "text-[#632274] hover:bg-[#f6e7df]"
                                }`}
                            >
                                <Bell className="w-5 h-5" />
                                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                            </button>

                            {isNotificationOpen && (
                                <div
                                    className={`absolute right-0 mt-2 w-80 rounded-lg shadow-lg overflow-hidden ${
                                        isDark
                                            ? "bg-gray-800 border border-gray-700"
                                            : "bg-[#fff8f3] border border-[#efb7a7]"
                                    }`}
                                >
                                    <div
                                        className={`px-4 py-3 border-b ${
                                            isDark
                                                ? "border-gray-700"
                                                : "border-[#efb7a7]"
                                        }`}
                                    >
                                        <h3
                                            className={`font-semibold ${
                                                isDark
                                                    ? "text-white"
                                                    : "text-[#241018]"
                                            }`}
                                        >
                                            Notifications
                                        </h3>
                                    </div>
                                    <div className="max-h-96 overflow-y-auto">
                                        <a
                                            href="#"
                                            className={`flex px-4 py-3 border-b transition-colors ${
                                                isDark
                                                    ? "border-gray-700 hover:bg-gray-700"
                                                    : "border-gray-200 hover:bg-gray-50"
                                            }`}
                                        >
                                            <div className="flex-1">
                                                <p
                                                    className={`text-sm ${
                                                        isDark
                                                            ? "text-gray-200"
                                                            : "text-gray-800"
                                                    }`}
                                                >
                                                    New order received
                                                </p>
                                                <p
                                                    className={`text-xs mt-1 ${
                                                        isDark
                                                            ? "text-gray-400"
                                                            : "text-gray-500"
                                                    }`}
                                                >
                                                    2 minutes ago
                                                </p>
                                            </div>
                                        </a>
                                        <a
                                            href="#"
                                            className={`flex px-4 py-3 border-b transition-colors ${
                                                isDark
                                                    ? "border-gray-700 hover:bg-gray-700"
                                                    : "border-gray-200 hover:bg-gray-50"
                                            }`}
                                        >
                                            <div className="flex-1">
                                                <p
                                                    className={`text-sm ${
                                                        isDark
                                                            ? "text-gray-200"
                                                            : "text-gray-800"
                                                    }`}
                                                >
                                                    User registration
                                                </p>
                                                <p
                                                    className={`text-xs mt-1 ${
                                                        isDark
                                                            ? "text-gray-400"
                                                            : "text-gray-500"
                                                    }`}
                                                >
                                                    1 hour ago
                                                </p>
                                            </div>
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
 */}
                        {/* Profile menu */}
                        <div className="relative" ref={profileRef}>
                            <button
                                onClick={() => setIsProfileOpen(!isProfileOpen)}
                                className={`flex items-center p-2 rounded-lg transition-colors ${
                                    isDark
                                        ? "text-gray-300 hover:bg-gray-700"
                                        : "text-[#632274] hover:bg-[#f6e7df]"
                                }`}
                            >
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center overflow-hidden ${
                                        artistLogo
                                            ? ""
                                            : "bg-[#e51669] text-white"
                                    }`}
                                >
                                    {artistLogo ? (
                                        <img
                                            src={artistLogo}
                                            alt={artistName || "Profile"}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <User className="w-5 h-5 text-white" />
                                    )}
                                </div>
                            </button>

                            {isProfileOpen && (
                                <div
                                    className={`absolute right-0 mt-2 w-56 rounded-lg shadow-lg overflow-hidden ${
                                        isDark
                                            ? "bg-gray-800 border border-gray-700"
                                            : "bg-white border border-gray-200"
                                    }`}
                                >
                                    <div
                                        className={`px-4 py-3 border-b ${
                                            isDark
                                                ? "border-gray-700"
                                                : "border-gray-200"
                                        }`}
                                    >
                                        <p
                                            className={`text-sm font-semibold ${
                                                isDark
                                                    ? "text-white"
                                                    : "text-gray-900"
                                            }`}
                                        >
                                            {artistName || "Artist"}
                                        </p>
                                        <p
                                            className={`text-xs ${
                                                isDark
                                                    ? "text-gray-400"
                                                    : "text-[#8a3c64]"
                                            }`}
                                        >
                                            {planName || "Plan unavailable"}
                                        </p>
                                    </div>

                                    <Link
                                        href="/profile"
                                        className={`flex items-center px-4 py-3 text-sm transition-colors ${
                                            isDark
                                                ? "text-gray-300 hover:bg-gray-700"
                                                : "text-[#632274] hover:bg-[#f6e7df]"
                                        }`}
                                    >
                                        <User className="w-4 h-4 mr-3" />
                                        Profile
                                    </Link>
                                    {/*  <a
                                        href="#"
                                        className={`flex items-center px-4 py-3 text-sm transition-colors ${
                                            isDark
                                                ? "text-gray-300 hover:bg-gray-700"
                                                : "text-gray-700 hover:bg-gray-100"
                                        }`}
                                    >
                                        <Settings className="w-4 h-4 mr-3" />
                                        Settings
                                    </a> */}
                                    <Link
                                        href="#"
                                        onClick={handleLogout}
                                        className={`flex items-center px-4 py-3 text-sm border-t transition-colors ${
                                            isDark
                                                ? "text-gray-300 hover:bg-gray-700 border-gray-700"
                                                : "text-[#632274] hover:bg-[#f6e7df] border-[#efb7a7]"
                                        }`}
                                    >
                                        <LogOut className="w-4 h-4 mr-3" />
                                        Logout
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
