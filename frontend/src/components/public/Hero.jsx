"use client";

import { ArrowRight, Star } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Hero() {
    const router = useRouter();

    const handleGetStarted = () => router.push("/register");

    const handleHowItWorks = () => {
        const el = document.getElementById("features");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <section
            id="hero"
            className="relative overflow-hidden bg-[#fbf3ed] pt-[94px]"
        >
            <div className="mx-auto grid min-h-[calc(100vh-94px)] w-full max-w-[1416px] items-center gap-14 px-8 py-16 lg:grid-cols-[0.86fr_1.14fr] lg:py-20">
                <div className="max-w-[735px]">
                    <div className="mb-12 flex items-center gap-4 text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#e51669]">
                        <span className="h-px w-[46px] bg-[#e51669]" />
                        <span>The studio OS for makeup artists</span>
                    </div>

                    <h1 className="font-serif text-[48px] font-normal leading-[0.98] tracking-[-0.03em] text-[#632274] sm:text-[62px] lg:text-[72px]">
                        Run the{" "}
                        <span className="italic text-[#e51669]">artistry</span>,
                        <br />
                        we&apos;ll run the
                        <br />
                        <span className="italic">business.</span>
                    </h1>

                    <p className="mt-12 max-w-[680px] text-[21px] font-normal leading-[1.45] text-[#8a3c64]">
                        GlamSync is the all-in-one studio platform built for
                        independent makeup artists. Bookings, client records,
                        invoicing, and a portfolio that sells - in one elegant
                        workspace.
                    </p>

                    <div className="mt-12 flex flex-col gap-5 sm:flex-row">
                        <button
                            onClick={handleGetStarted}
                            className="inline-flex h-[64px] items-center justify-center gap-3 bg-[#e51669] px-9 text-[16px] font-semibold text-white transition hover:bg-[#cf125c]"
                        >
                            Start free trial
                            <ArrowRight
                                className="h-[18px] w-[18px]"
                                strokeWidth={1.8}
                                style={{ color: "#ffffff" }}
                            />
                        </button>
                        <button
                            onClick={handleHowItWorks}
                            className="inline-flex h-[64px] items-center justify-center border border-[#632274] px-9 text-[16px] font-semibold text-[#632274] transition hover:bg-[#f6e7df]"
                        >
                            See how it works
                        </button>
                    </div>

                    {/* <div className="mt-14 flex flex-wrap items-center gap-8">
                        <div className="flex -space-x-3">
                            <span className="h-10 w-10 rounded-full border-2 border-[#fbf3ed] bg-[url('/avatar.png')] bg-cover bg-center" />
                            <span className="h-10 w-10 rounded-full border-2 border-[#fbf3ed] bg-[#d78155]" />
                            <span className="h-10 w-10 rounded-full border-2 border-[#fbf3ed] bg-[url('/hero_image.jpg')] bg-cover bg-center" />
                        </div>
                        <div>
                            <div className="flex gap-1">
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <Star
                                        key={index}
                                        className="h-4 w-4 fill-[#632274]"
                                        strokeWidth={0}
                                        style={{ color: "#632274" }}
                                    />
                                ))}
                            </div>
                            <p className="mt-2 text-[13px] font-medium text-[#8a3c64]">
                                Trusted by 3,200+ artists worldwide
                            </p>
                        </div>
                    </div> */}
                </div>

                <div className="relative w-full max-w-[620px] justify-self-center lg:justify-self-end">
                    <img
                        src="/hero_image.jpg"
                        alt="Makeup artist applying makeup"
                        className="h-[520px] w-full object-cover object-center lg:h-[585px]"
                    />

                    <div className="absolute -bottom-8 left-1/2 w-[300px] -translate-x-1/2 border border-[#efb7a7] bg-[#fbf3ed] px-6 py-6 shadow-[0_18px_45px_rgba(74,36,55,0.12)] sm:left-[-62px] sm:w-[360px] sm:translate-x-0 lg:w-[390px] lg:px-8 lg:py-8">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#8a3c64] lg:text-[13px]">
                            Today · Friday
                        </p>
                        <p className="mt-5 font-serif text-[25px] font-normal leading-none text-[#632274] lg:text-[34px]">
                            7 bookings - &#8377;32,840
                        </p>
                        <div className="mt-6 h-px bg-[#efb7a7]" />
                        <div className="mt-5 space-y-3 text-[14px] text-[#241018] lg:text-[18px]">
                            <div className="flex items-center justify-between gap-4">
                                <span>10:00 · Bridal trial</span>
                                <span className="text-[#8a3c64]">Maya</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <span>14:30 · Editorial</span>
                                <span className="text-[#8a3c64]">Iris</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <span>18:00 · Evening glam</span>
                                <span className="text-[#8a3c64]">Noor</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
