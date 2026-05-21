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
        <div className="bg-[#fbf3ed] pt-[94px] text-[#250019]">
            <div className="mx-auto grid min-h-[calc(100vh-94px)] w-full max-w-[1416px] items-center gap-10 px-8 py-16 lg:grid-cols-[1fr_0.82fr] lg:py-24">
                <section className="border border-[#efb7a7] bg-[#410825] p-8 text-white lg:p-10">
                    <div className="mb-10 flex items-center gap-4 text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#f9ded3]">
                        <span className="h-px w-[46px] bg-[#e51669]" />
                        <span>Welcome back</span>
                    </div>
                    <h1 className="font-serif text-[44px] font-normal leading-[1.04] tracking-[-0.035em] text-white sm:text-[58px] lg:text-[68px]">
                        Everything you need to run your studio, right where you
                        left it.
                    </h1>
                    <p className="mt-10 max-w-[720px] text-[18px] font-medium leading-[1.55] text-[#f9ded3]">
                        Keep bridal looks, editorial shoots, masterclasses,
                        client notes, invoices, and bookings organized in one
                        calm workspace.
                    </p>

                    <div className="mt-12 grid border-l border-t border-[#8a3c64] sm:grid-cols-2">
                        <div className="border-b border-r border-[#8a3c64] p-6">
                            <p className="font-serif text-[42px] font-normal leading-none text-white">
                                1.2k
                            </p>
                            <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.28em] text-[#f9ded3]">
                                Glam Looks
                            </p>
                        </div>
                        <div className="border-b border-r border-[#8a3c64] p-6">
                            <p className="font-serif text-[42px] font-normal leading-none text-white">
                                98%
                            </p>
                            <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.28em] text-[#f9ded3]">
                                Happy Brides
                            </p>
                        </div>
                    </div>

                    <p className="mt-10 text-[16px] font-medium text-[#f9ded3]">
                        New to the platform?
                        <Link
                            href="/register"
                            className="ml-2 inline-flex items-center gap-1 font-semibold text-white underline decoration-[#e51669] underline-offset-4"
                        >
                            Create an account
                            <ArrowRight size={14} />
                        </Link>
                    </p>
                </section>

                <form
                    onSubmit={handleSubmit}
                    className="border border-[#efb7a7] bg-[#fbf3ed] p-8 lg:p-10"
                >
                    <div className="mb-8">
                        <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#e51669]">
                            Artist Portal
                        </p>
                        <h2 className="mt-5 font-serif text-[40px] font-normal leading-none tracking-[-0.025em] text-[#632274]">
                            Sign in to continue
                        </h2>
                        <p className="mt-5 text-[16px] font-medium leading-[1.5] text-[#8a3c64]">
                            We will keep you logged in on this device for 30
                            days.
                        </p>
                    </div>

                    {error && (
                        <p className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                            {error}
                        </p>
                    )}

                    <div className="space-y-5">
                        <label className="block">
                            <span className="mb-2 block text-sm font-semibold text-[#632274]">
                                Email address
                            </span>
                            <div className="relative border border-[#efb7a7] bg-white px-4 py-3 transition focus-within:border-[#e51669]">
                                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 !text-[#8a3c64]" />
                                <input
                                    name="email"
                                    type="email"
                                    autoComplete="off"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="artist@example.com"
                                    className="w-full border-0 bg-transparent pl-8 text-[15px] font-medium text-[#250019] placeholder:text-[#b47a97] focus:outline-none"
                                />
                            </div>
                        </label>
                        <label className="block">
                            <span className="mb-2 block text-sm font-semibold text-[#632274]">
                                Password
                            </span>
                            <div className="relative border border-[#efb7a7] bg-white px-4 py-3 transition focus-within:border-[#e51669]">
                                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 !text-[#8a3c64]" />
                                <input
                                    name="password"
                                    type="password"
                                    autoComplete="off"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    className="w-full border-0 bg-transparent pl-8 text-[15px] font-medium text-[#250019] placeholder:text-[#b47a97] focus:outline-none"
                                />
                            </div>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-8 inline-flex h-[58px] w-full items-center justify-center bg-[#e51669] px-8 text-[16px] font-semibold text-white transition hover:bg-[#cf125c] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>
            </div>
        </div>
    );
}
