"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RatingStars from "./RatingStars";

const glamBadges = [
    "Bridal teams",
    "Editorial shoots",
    "Kit tracking",
    "Client briefs",
];

export default function Hero() {
    const router = useRouter();

    const handleGetStarted = () => router.push("/register");

    return (
        <section
            id="hero"
            className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-50"
        >
            <div className="pointer-events-none absolute -left-10 top-20 h-72 w-72 rounded-[45%] bg-gradient-to-br from-purple-200 via-fuchsia-100 to-white opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-32 h-96 w-96 rounded-[50%] bg-gradient-to-br from-fuchsia-200 via-purple-100 to-amber-100 opacity-70 blur-[150px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-0 hidden h-64 rounded-[40%] bg-gradient-to-br from-amber-100 via-white to-pink-100 opacity-90 blur-[140px] md:block" />

            <div className="relative mx-auto flex min-h-screen w-5/6 items-center px-4 py-20 sm:px-6 lg:px-8">
                <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="relative space-y-8 text-left">
                        <p className="text-xs uppercase tracking-[0.45em] text-slate-400">
                            Artist command center
                        </p>
                        <h1 className="text-4xl font-semibold leading-tight text-slate-900 md:text-5xl">
                            Manage every glam session with the same polish your
                            clients feel on set.
                        </h1>
                        <p className="text-base text-slate-600">
                            GlamSync keeps bridal timelines, editorial look
                            books, kit cleaning notes, and premium bookings
                            organized in one luxurious workspace that mirrors
                            the login/register aesthetic.
                        </p>

                        {/* <div className="flex flex-wrap gap-3">
                            {glamBadges.map((badge) => (
                                <span
                                    key={badge}
                                    className="rounded-3xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm font-medium text-slate-600 shadow-sm backdrop-blur"
                                >
                                    {badge}
                                </span>
                            ))}
                        </div> */}

                        <div className="flex flex-col items-start gap-4 sm:flex-row">
                            <button
                                onClick={handleGetStarted}
                                className="w-full rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-8 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 sm:w-auto"
                            >
                                Start free trial
                            </button>
                            <Link
                                href="/login"
                                className="w-full rounded-full border border-slate-200 px-8 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-purple-200 hover:text-purple-600 sm:w-auto"
                            >
                                Sign in instead
                            </Link>
                        </div>

                        {/* <div className="flex flex-wrap items-center gap-4 rounded-[28px] border border-slate-200/70 bg-white/80 p-4 shadow-lg backdrop-blur">
                            <div className="flex -space-x-2">
                                {[...Array(5)].map((_, index) => (
                                    <div
                                        key={`avatar-${index}`}
                                        className="h-10 w-10 rounded-full border-2 border-white bg-gradient-to-br from-purple-500 to-fuchsia-500"
                                    />
                                ))}
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-900">
                                    2,500+ artists onboarded
                                </p>
                                <div className="flex items-center text-xs text-slate-500">
                                    <RatingStars rating={5} />
                                    <span className="ml-2">
                                        5.0 average reviews
                                    </span>
                                </div>
                            </div>
                            <div className="ml-auto text-right">
                                <p className="text-3xl font-semibold text-slate-900">
                                    92%
                                </p>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                                    faster bookings
                                </p>
                            </div>
                        </div> */}
                    </div>

                    <div className="relative">
                        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[32px] bg-gradient-to-r from-purple-200/40 via-rose-100/40 to-amber-100/40 blur-2xl" />
                        <div className="rounded-[32px] border border-white/70 bg-white/90 p-6 shadow-2xl backdrop-blur">
                            {/* <div className="space-y-4">
                                <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
                                            Live today
                                        </p>
                                        <p className="text-2xl font-semibold text-slate-900">
                                            42 stunning looks
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white">
                                        synced
                                    </span>
                                </div>
                                <div className="rounded-2xl border border-slate-100 bg-white p-4">
                                    <p className="text-sm font-semibold text-slate-900">
                                        Kit readiness
                                    </p>
                                    <p className="text-sm text-slate-500">
                                        Brushes sanitized • palettes packed
                                    </p>
                                    <div className="mt-4 h-2 rounded-full bg-slate-100">
                                        <div
                                            className="h-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500"
                                            style={{ width: "78%" }}
                                        />
                                    </div>
                                </div>
                                <div className="rounded-[28px] bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 p-4 text-white shadow-lg">
                                    <p className="text-xs uppercase tracking-[0.35em] text-white/70">
                                        upcoming bridal party
                                    </p>
                                    <p className="mt-2 text-3xl font-semibold">
                                        June 24 • Mumbai
                                    </p>
                                    <p className="text-sm text-white/80">
                                        7 looks • 3 assistants • dual locations
                                    </p>
                                </div>
                            </div> */}
                            <div className="mt-0 overflow-hidden rounded-[28px]">
                                <img
                                    src="/hero_image.jpg"
                                    alt="Makeup artist"
                                    className="h-92 w-full rounded-[28px] object-cover shadow-xl"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
