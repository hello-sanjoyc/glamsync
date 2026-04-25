"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
    {
        question: "What is this platform for makeup artists?",
        answer: (
            <>
                This platform is designed to help professional makeup artists
                (MUAs) manage their entire business online — from client
                bookings and payments to analytics and reminders. MUAs can
                easily create a personalized profile, showcase services, manage
                appointments, and communicate with customers effortlessly.
            </>
        ),
    },
    {
        question: "Is there a free trial available?",
        answer: (
            <>
                Yes! Every newly registered makeup artist gets 30 days of free
                access to all premium features. During this period, you can
                explore everything — booking management, client notifications,
                invoices, and reports — without any restrictions.
            </>
        ),
    },
    {
        question: "What happens after the 30-day free trial ends?",
        answer: (
            <>
                After 30 days, your access will be based on the subscription
                plan you choose — Starter, Professional, or Elite. You can
                upgrade or downgrade anytime according to your business needs.
            </>
        ),
    },
    {
        question: "What are the available subscription plans?",
        answer: (
            <>
                <p>We offer three monthly subscription plans:</p>
                <ul className="list-disc ml-5 space-y-1">
                    <li>
                        <strong>Starter:</strong> ₹299/month
                    </li>
                    <li>
                        <strong>Professional:</strong> ₹899/month
                    </li>
                    <li>
                        <strong>Elite:</strong> ₹1999/month
                    </li>
                </ul>
                <p className="mt-2">
                    Each plan provides different levels of access to bookings,
                    customers, analytics, and support.
                </p>
            </>
        ),
    },
    {
        question: "Are there discounts for annual subscriptions?",
        answer: (
            <>
                <p>
                    Yes! If you choose an annual plan, you'll receive attractive
                    discounts:
                </p>
                <ul className="list-disc ml-5 space-y-1">
                    <li>
                        <strong>Starter:</strong> 15% off
                    </li>
                    <li>
                        <strong>Professional:</strong> 20% off
                    </li>
                    <li>
                        <strong>Elite:</strong> 25% off
                    </li>
                </ul>
                <p className="mt-2">
                    Annual billing helps you save more while enjoying
                    uninterrupted service.
                </p>
            </>
        ),
    },
    {
        question: "How can I book an appointment through the platform?",
        answer: (
            <>
                Once you're logged in, simply select the{" "}
                <strong>service</strong> and <strong>addons</strong> you wish to
                offer, set the preferred date and time, and confirm the booking.
                The system automatically sends confirmation details to the
                client's <strong>email and WhatsApp</strong>.
            </>
        ),
    },
    {
        question: "How do customers receive booking confirmation and invoices?",
        answer: (
            <>
                After every confirmed appointment, your client receives an{" "}
                <strong>instant confirmation message</strong> and a{" "}
                <strong>digital invoice</strong> via both <strong>email</strong>{" "}
                and <strong>WhatsApp</strong>. The invoice includes details of
                the services, addons, payment mode, and date.
            </>
        ),
    },
    {
        question: "What are the available payment options?",
        answer: (
            <>
                Customers can pay either online or offline:
                <ul className="list-disc ml-5 space-y-1">
                    <li>
                        <strong>Online Payments:</strong> You can send a{" "}
                        <strong>secure payment link</strong> directly to the
                        customer for quick transactions.
                    </li>
                    <li>
                        <strong>Offline Payments:</strong> Record the payment
                        manually within your dashboard for proper tracking and
                        analytics.
                    </li>
                </ul>
            </>
        ),
    },
    {
        question: "Can I track my payments and pending dues?",
        answer: (
            <>
                <p>
                    Absolutely! Your dashboard includes real-time analytics that
                    show payments received, pending payments, and overall
                    revenue performance.
                </p>
                <p>
                    You can also filter data by date range, service type, or
                    customer for precise insights.
                </p>
            </>
        ),
    },
    {
        question: "What kind of analytics and reports are available?",
        answer: (
            <>
                <p>You get detailed business analytics, including:</p>
                <ul className="list-disc ml-5 space-y-1">
                    <li>Daily, weekly, or monthly booking statistics</li>
                    <li>Most popular services and addons</li>
                    <li>Total payments received vs. pending</li>
                    <li>Customer engagement trends</li>
                </ul>
                <p className="mt-2">
                    These insights help you optimize time, services, and
                    marketing efforts effectively.
                </p>
            </>
        ),
    },
    {
        question: "Can I upgrade or downgrade my plan anytime?",
        answer: (
            <>
                <p>
                    Yes, you can change your subscription plan anytime from your
                    dashboard. Upgrades take effect immediately, while
                    downgrades apply after your current billing cycle ends.
                </p>
            </>
        ),
    },
    {
        question: "What happens if I don't renew my subscription?",
        answer: (
            <>
                <p>
                    If your plan expires or isn't renewed, your account moves
                    into a restricted mode — you'll still have access to
                    historical data, but you won't be able to create new
                    bookings until you subscribe again.
                </p>
            </>
        ),
    },
    {
        question: "How do I receive customer support?",
        answer: (
            <>
                <p>
                    You can reach our support team via call or email for any
                    assistance — from onboarding help to billing queries. We're
                    here to ensure your business runs smoothly.
                </p>
            </>
        ),
    },
    {
        question: "Is my data secure on the platform?",
        answer: (
            <>
                <p>
                    Yes. We use industry-standard encryption and secure payment
                    gateways to protect your data and transactions. Your
                    customer information and booking details remain private and
                    safe.
                </p>
            </>
        ),
    },
    {
        question: "Why should makeup artists choose this platform?",
        answer: (
            <>
                <p>
                    Because it's built specifically for beauty professionals —
                    not generic booking tools. You get an all-in-one solution
                    to:
                </p>
                <ul className="list-disc ml-5 space-y-1">
                    <li>Manage clients and services</li>
                    <li>Automate reminders and invoices</li>
                    <li>Accept payments online</li>
                    <li>Access real-time analytics</li>
                </ul>
                <p className="mt-2">
                    All wrapped in a simple, intuitive interface designed for
                    makeup artists.
                </p>
            </>
        ),
    },
];

export default function FAQs() {
    const [openIndex, setOpenIndex] = useState(null);

    const toggleAccordion = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <section
            id="faqs"
            className="relative overflow-hidden bg-gradient-to-br from-purple-50 via-white to-rose-50"
        >
            <div className="pointer-events-none absolute left-0 top-16 h-72 w-72 rounded-[45%] bg-gradient-to-br from-purple-200 via-fuchsia-100 to-white opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-24 h-80 w-80 rounded-[50%] bg-gradient-to-br from-amber-100 via-white to-pink-100 opacity-70 blur-[150px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-10 hidden h-64 rounded-[45%] bg-gradient-to-br from-sky-100 via-white to-purple-100 opacity-70 blur-[130px] lg:block" />

            <div className="relative mx-auto w-5/6 px-4 py-28 sm:px-6 lg:px-8">
                <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.45em] text-slate-400">
                        FAQ
                    </p>
                    <h2 className="mt-4 text-4xl font-semibold text-slate-900">
                        Everything artists ask before signing in.
                    </h2>
                    <p className="mt-4 text-base text-slate-600">
                        Same dreamy gradients, glass shells, and polished
                        language from the auth flow carry through this support
                        section.
                    </p>
                </div>

                <div className="mt-12 space-y-4">
                    {faqs.map((faq, index) => {
                        const isOpen = openIndex === index;
                        return (
                            <div
                                key={faq.question}
                                className={`rounded-[28px] border p-4 shadow-xl backdrop-blur transition ${
                                    isOpen
                                        ? "border-purple-200 bg-white"
                                        : "border-white/40 bg-white/70 hover:border-purple-100"
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(index)}
                                    aria-expanded={isOpen}
                                    className="flex w-full items-center justify-between text-left"
                                >
                                    <span className="text-lg font-semibold text-slate-900">
                                        {faq.question}
                                    </span>
                                    <span
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border text-slate-600 transition ${
                                            isOpen
                                                ? "border-purple-200 bg-purple-50 text-purple-600"
                                                : "border-slate-200"
                                        }`}
                                    >
                                        <ChevronDown
                                            className={`h-5 w-5 transition-transform ${
                                                isOpen ? "rotate-180" : ""
                                            }`}
                                        />
                                    </span>
                                </button>
                                {isOpen && (
                                    <div className="mt-4 border-t border-slate-100 pt-4 text-base text-slate-600">
                                        {faq.answer}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="mt-12 flex flex-col items-center gap-4 rounded-[32px] border border-white/40 bg-white/80 p-6 text-center shadow-2xl backdrop-blur sm:flex-row sm:justify-between">
                    <div>
                        <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                            Still curious?
                        </p>
                        <p className="text-sm text-slate-600">
                            Our concierge team replies within a business day
                            with kit-tested answers.
                        </p>
                    </div>
                    <Link
                        href="mailto:hello@beautical.studio"
                        className="rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-500/40 transition hover:opacity-90"
                    >
                        Email support
                    </Link>
                </div>
            </div>
        </section>
    );
}
