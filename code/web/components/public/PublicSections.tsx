import Link from "next/link";
import {
    ArrowRight,
    Bell,
    CalendarDays,
    Camera,
    Check,
    CreditCard,
    HeartHandshake,
    MoveRight,
    Package,
    Sparkles,
    Users,
    WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FAQS } from "@/content/faq";
import { verifiedTestimonials } from "@/content/proof";
import { PLAN, TRIAL_MONTHS } from "@/lib/pricing";
import { ProductShot } from "./ProductShot";
import { FeatureCard } from "./FeatureCard";
import { PricingCard } from "./PricingCard";
import { TestimonialCard } from "./TestimonialCard";

const features = [
    {
        icon: CalendarDays,
        title: "Online booking",
        description:
            "Give clients a clear way to request appointments while keeping your schedule in view.",
    },
    {
        icon: Users,
        title: "Client CRM",
        description:
            "Keep preferences, notes and past appointments together for more personalised service.",
    },
    {
        icon: CreditCard,
        title: "Invoicing and payments",
        description:
            "Manage invoices and keep track of payments alongside the work they relate to.",
    },
    {
        icon: Bell,
        title: "Automatic reminders",
        description:
            "Make appointment follow-up part of your routine instead of another manual task.",
    },
    {
        icon: Camera,
        title: "Portfolio",
        description:
            "Present your work so prospective clients can understand your style before they book.",
    },
    {
        icon: WandSparkles,
        title: "Marketing",
        description:
            "Stay in touch with clients through relevant offers and follow-up messages.",
    },
    {
        icon: Package,
        title: "Inventory and kit",
        description:
            "Keep kit details in one place when planning for upcoming appointments.",
    },
];
const marqueeItems = [
    "Bookings",
    "Client CRM",
    "Invoicing",
    "Portfolio",
    "Inventory",
    "Marketing",
    "Contracts",
    "Reports",
];
export function CapabilitiesMarquee() {
    return (
        <section
            aria-label="GlamSync tools"
            className="capabilities-marquee border-y border-[#eac4b8] bg-[#fae6dd]"
        >
            <div className="capabilities-marquee-track">
                {[false, true].map((duplicate) => (
                    <ul
                        key={String(duplicate)}
                        aria-hidden={duplicate || undefined}
                        className="capabilities-marquee-group"
                    >
                        {marqueeItems.map((item) => (
                            <li
                                key={item}
                                className="font-marquee flex shrink-0 items-center whitespace-nowrap text-[clamp(1.325rem,2.6vw,2.875rem)] leading-[1.15] text-roseDark"
                            >
                                {item}
                                <span
                                    aria-hidden="true"
                                    className="mx-4 font-sans text-[.55em] not-italic text-rosePrimary md:mx-6"
                                >
                                    ·
                                </span>
                            </li>
                        ))}
                    </ul>
                ))}
            </div>
        </section>
    );
}
export function FeaturesSection() {
    return (
        <section id="features" className="section-pad bg-[#fffaf9]">
            <div className="container-page">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                        Seven connected tools
                    </p>
                    <h2 className="font-editorial mt-4 text-4xl leading-tight md:text-5xl">
                        Everything your studio needs in one place
                    </h2>
                    <p className="mt-5 text-plumMuted">
                        GlamSync brings bookings, client details, invoices and
                        your portfolio into a single workspace for independent
                        makeup artists.
                    </p>
                </div>
                <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {features.map((feature) => (
                        <FeatureCard key={feature.title} {...feature} />
                    ))}
                </div>
                <div className="mt-8 text-center">
                    <Link
                        href="/features"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-rosePrimary hover:underline"
                    >
                        Explore all features <ArrowRight size={16} />
                    </Link>
                </div>
            </div>
        </section>
    );
}
export function HowItWorks() {
    const steps = [
        [
            "Set up services",
            "Add your services and availability so clients know what they can book.",
        ],
        [
            "Share your link",
            "Put your booking link where clients already find you, including your social profile.",
        ],
        [
            "Manage the day",
            "Keep requests, reminders and payment details organised in your workspace.",
        ],
    ];
    return (
        <section
            id="how-it-works"
            className="section-pad border-y border-[#f0e5e8] bg-white"
        >
            <div className="container-page text-center">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                    Simple from day one
                </p>
                <h2 className="font-editorial mt-4 text-4xl md:text-5xl">
                    How GlamSync works
                </h2>
                <p className="mx-auto mt-5 max-w-2xl text-plumMuted">
                    Start with the services you offer, share a clear booking
                    path, then manage the details from one place.
                </p>
                <div className="mt-13 grid items-start gap-5 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                    {steps.map(([title, description], index) => (
                        <div key={title} className="contents">
                            <div className="mx-auto max-w-xs">
                                <span className="mx-auto flex h-15 w-15 items-center justify-center rounded-full bg-[#f9e6ec] font-editorial text-2xl font-bold text-rosePrimary">
                                    0{index + 1}
                                </span>
                                <h3 className="font-editorial mt-5 text-2xl">
                                    {title}
                                </h3>
                                <p className="mt-3 text-sm leading-7 text-plumMuted">
                                    {description}
                                </p>
                            </div>
                            {index < 2 && (
                                <MoveRight
                                    size={23}
                                    className="mx-auto mt-5 hidden text-[#d9a8bb] md:block"
                                />
                            )}
                        </div>
                    ))}
                </div>
                <div className="mx-auto mt-12 max-w-4xl">
                    <ProductShot
                        name="booking-calendar"
                        alt="GlamSync booking calendar preview"
                    />
                    <p className="mt-3 text-center text-xs text-plumSoft">
                        Interface illustration. Real product screenshots will be
                        added after owner review.
                    </p>
                </div>
            </div>
        </section>
    );
}
export function DashboardHighlight() {
    return (
        <section className="section-pad blush-gradient overflow-hidden">
            <div className="container-page grid items-center gap-12 lg:grid-cols-[.8fr_1.2fr]">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                        A clear view of your business
                    </p>
                    <h2 className="font-editorial mt-5 text-4xl leading-tight md:text-5xl">
                        Powerful dashboard.
                        <br />
                        <span className="text-rosePrimary">Total control.</span>
                    </h2>
                    <p className="mt-6 max-w-md leading-8 text-plumMuted">
                        See appointments, client details and revenue information
                        together so you can plan your next working day.
                    </p>
                    <ul className="mt-7 space-y-3">
                        {[
                            "Booking overview",
                            "Revenue and invoice records",
                            "Popular services",
                            "Client history",
                        ].map((item) => (
                            <li
                                key={item}
                                className="flex items-center gap-3 text-sm"
                            >
                                <span className="rounded-full bg-white p-1 text-rosePrimary">
                                    <Check size={13} />
                                </span>
                                {item}
                            </li>
                        ))}
                    </ul>
                    <Button href="/book-demo" className="mt-8">
                        See the workspace <ArrowRight size={16} />
                    </Button>
                </div>
                <div className="rotate-[1.2deg]">
                    <ProductShot
                        name="booking-calendar"
                        alt="GlamSync dashboard preview"
                    />
                </div>
            </div>
        </section>
    );
}
export function TestimonialsSection() {
    if (!verifiedTestimonials.length) return null;
    return (
        <section className="section-pad bg-white">
            <div className="container-page">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                    Verified client stories
                </p>
                <h2 className="font-editorial mt-4 text-4xl md:text-5xl">
                    What artists say
                </h2>
                <div className="mt-10 grid gap-5 md:grid-cols-3">
                    {verifiedTestimonials.map((item) => (
                        <TestimonialCard
                            key={item.name}
                            name={item.name}
                            role={item.role}
                            quote={item.quote}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
export function PricingSection({ compact = false }: { compact?: boolean }) {
    return (
        <section id="pricing" className="section-pad bg-[#fff8f8]">
            <div className="container-page">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                        One plan, everything included
                    </p>
                    <h2 className="font-editorial mt-4 text-4xl md:text-5xl">
                        Simple pricing for your studio
                    </h2>
                    <p className="mt-5 text-plumMuted">
                        One {PLAN.name} plan with everything a studio needs.
                        Try it free for {TRIAL_MONTHS} months, then pay
                        monthly or save by paying yearly. All amounts are
                        shown in INR.
                    </p>
                </div>
                <div className="mx-auto mt-13 grid max-w-3xl gap-5 md:grid-cols-2">
                    <PricingCard billingCycle="monthly" />
                    <PricingCard billingCycle="yearly" />
                </div>
                {compact && (
                    <>
                        <p className="mt-7 text-center text-sm text-plumMuted">
                            Need a larger arrangement?{" "}
                            <a
                                href="mailto:hello@glamsync.app"
                                className="font-semibold text-rosePrimary hover:underline"
                            >
                                Contact the team
                            </a>
                            .
                        </p>
                        <p className="mt-3 text-center text-xs text-plumSoft">
                            Last updated: 21 December 2026
                        </p>
                    </>
                )}
            </div>
        </section>
    );
}
export function FAQSection({ limit }: { limit?: number }) {
    const items = limit ? FAQS.slice(0, limit) : FAQS;
    return (
        <section id="faq" className="section-pad bg-white">
            <div className="container-page">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                        Good to know
                    </p>
                    <h2 className="font-editorial mt-4 text-4xl md:text-5xl">
                        Frequently asked questions
                    </h2>
                    <p className="mx-auto mt-5 max-w-lg leading-7 text-plumMuted">
                        Direct answers to common questions about booking, plans
                        and client management.
                    </p>
                </div>
                <div className="mt-10 space-y-3">
                    {items.map((item) => (
                        <details
                            key={item.question}
                            className="group rounded-2xl border border-[#eee3e6] bg-[#fffafa] p-5"
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden">
                                {item.question}
                                <span className="text-xl font-light text-rosePrimary group-open:rotate-45">
                                    +
                                </span>
                            </summary>
                            <p className="mt-3 pr-7 text-sm leading-7 text-plumMuted">
                                {item.answer}
                            </p>
                        </details>
                    ))}
                    {limit && (
                        <div className="pt-4 text-center">
                            <Link
                                href="/faq"
                                className="inline-flex items-center gap-2 text-sm font-semibold text-rosePrimary hover:underline"
                            >
                                Read all questions <ArrowRight size={15} />
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
export function AboutSection() {
    return (
        <section id="about" className="bg-[#fffaf9] py-14">
            <div className="container-page flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#f1e0e6] bg-white p-8 md:flex-row md:items-center md:p-10">
                <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-rosePrimary">
                        <Sparkles size={17} />
                        <p className="text-xs font-bold uppercase tracking-[.18em]">
                            Made with artists in mind
                        </p>
                    </div>
                    <h2 className="font-editorial mt-3 text-3xl">
                        Your artistry deserves an organised business behind it.
                    </h2>
                    <p className="mt-3 text-sm leading-7 text-plumMuted">
                        GlamSync is booking and studio software for independent
                        makeup artists in India, bringing client records,
                        invoicing and a portfolio into one workspace.
                    </p>
                </div>
                <Button href="/about" variant="outline">
                    About GlamSync <ArrowRight size={16} />
                </Button>
            </div>
        </section>
    );
}
export function FinalCTA() {
    return (
        <section className="rose-gradient py-21 text-white">
            <div className="container-page text-center">
                <HeartHandshake size={31} className="mx-auto text-white/80" />
                <h2 className="font-editorial mx-auto mt-5 max-w-3xl text-4xl md:text-5xl">
                    Ready to organise your beauty business?
                </h2>
                <p className="mx-auto mt-5 max-w-xl text-white/85">
                    Explore bookings, client records and invoices in one studio
                    workspace.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link
                        href="/register?plan_id=professional&billing_cycle=monthly"
                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-roseDark shadow-[0_12px_30px_rgba(67,16,52,.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#fff6f9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto sm:min-w-44"
                    >
                        Start free trial <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Link
                        href="/book-demo"
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/75 bg-white/10 px-7 py-3 text-sm font-bold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto sm:min-w-44"
                    >
                        Book a demo
                    </Link>
                </div>
            </div>
        </section>
    );
}
