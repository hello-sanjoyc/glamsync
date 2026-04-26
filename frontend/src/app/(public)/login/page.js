"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import {
    showError,
    showSuccess,
} from "@/components/protected/common/AxToastMessage";

export default function LoginPage() {
    const router = useRouter();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError("");
    };

    const validate = () => {
        if (!form.email.trim() || !form.password.trim()) {
            setError("Please enter both email and password.");
            return false;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(form.email)) {
            setError("Please enter a valid email address.");
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setLoading(true);
            setError("");
            const data = await apiRequest(API_ENDPOINTS.LOGIN, "POST", form);

            if (data?.token) localStorage.setItem("authToken", data.token);
            if (data?.refresh_token)
                localStorage.setItem("refreshToken", data.refresh_token);
            if (data?.artist) {
                localStorage.setItem("authName", data.artist.name);
                localStorage.setItem("authEmail", data.artist.email);
                localStorage.setItem("authLogo", data.artist.logo_url || "");
                localStorage.setItem("authPlan", data.artist.plan_name || "");
            }

            showSuccess(data?.message || "Login successful");
            router.push("/dashboard");
        } catch (err) {
            showError(err.message || "Login failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50">
            <div className="pointer-events-none absolute -left-20 top-16 h-72 w-72 rounded-[40%] bg-gradient-to-br from-purple-200 to-pink-200 opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute -right-10 top-1/3 h-80 w-80 rounded-[45%] bg-gradient-to-br from-fuchsia-100 via-purple-200 to-orange-200 opacity-80 blur-[120px]" />
            <div className="pointer-events-none absolute inset-x-1/3 top-8 hidden h-64 rounded-[40%] bg-gradient-to-br from-blue-100 via-white to-purple-100 opacity-70 blur-[80px] md:block" />
            <div className="pointer-events-none absolute left-12 top-1/2 hidden rotate-6 rounded-3xl bg-white/70 px-4 py-3 text-xs font-semibold text-purple-500 shadow-lg shadow-fuchsia-200 md:flex">
                💄 Lip Brush • Clean kit ready
            </div>
            <div className="pointer-events-none absolute right-8 top-24 hidden -rotate-3 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-pink-500 shadow-md shadow-pink-200 md:flex">
                💅 Fresh polish swatches
            </div>
            <div className="pointer-events-none absolute left-1/4 bottom-12 hidden rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-fuchsia-600 shadow-lg shadow-purple-200 md:flex">
                👁️ Mascara wand sanitized
            </div>
            <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-12">
                <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 p-8 text-white shadow-2xl">
                        <div className="absolute inset-y-0 right-0 w-56 rounded-full bg-white/20 blur-3xl" />
                        <div className="relative space-y-6">
                            <p className="text-xs uppercase tracking-[0.4em] text-white/70">
                                Welcome back
                            </p>
                            <h1 className="text-4xl font-semibold leading-tight">
                                Everything you need to run your studio, right
                                where you left it.
                            </h1>
                            <p className="text-sm text-white/80">
                                Keep your bridal looks, editorial shoots, and
                                masterclasses organized. Track product kits,
                                skin prep notes, and artist worksheets alongside
                                your bookings so every glam moment feels
                                effortless.
                            </p>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-lg">
                                    <p className="text-3xl font-semibold">
                                        1.2k
                                    </p>
                                    <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                                        Glam Looks
                                    </p>
                                </div>
                                <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-lg">
                                    <p className="text-3xl font-semibold">
                                        98%
                                    </p>
                                    <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                                        Happy Brides
                                    </p>
                                </div>
                            </div>
                            <p className="text-sm text-white/75">
                                New to the platform?
                                <Link
                                    href="/register"
                                    className="ml-2 inline-flex items-center gap-1 font-semibold text-white underline"
                                >
                                    Create an account
                                    <ArrowRight size={14} />
                                </Link>
                            </p>
                        </div>
                    </section>

                    <form
                        onSubmit={handleSubmit}
                        className="rounded-[32px] bg-white/90 p-8 shadow-2xl ring-1 ring-black/5 backdrop-blur"
                    >
                        <div className="mb-8 space-y-2">
                            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                                Artist Portal
                            </p>
                            <h2 className="text-3xl font-semibold text-slate-900">
                                Sign in to continue
                            </h2>
                            <p className="text-sm text-slate-500">
                                We will keep you logged in on this device for 30
                                days.
                            </p>
                        </div>

                        {error && (
                            <p className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                                {error}
                            </p>
                        )}

                        <div className="space-y-4">
                            <div className="group relative rounded-3xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition focus-within:ring-2 focus-within:ring-fuchsia-300">
                                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    name="email"
                                    type="email"
                                    autoComplete="off"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="Email address"
                                    className="w-full border-0 bg-transparent pl-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                                />
                            </div>
                            <div className="group relative rounded-3xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition focus-within:ring-2 focus-within:ring-fuchsia-300">
                                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    name="password"
                                    type="password"
                                    autoComplete="off"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Password"
                                    className="w-full border-0 bg-transparent pl-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-8 w-full rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading ? "Signing in..." : "Sign in"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
