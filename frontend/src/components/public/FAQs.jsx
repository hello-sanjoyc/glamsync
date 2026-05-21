"use client";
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
        <section id="faqs" className="overflow-hidden bg-[#fbf3ed]">
            <div className="mx-auto w-full max-w-[1416px] px-8 py-24 lg:py-[112px]">
                <div className="mb-16 w-full">
                    <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-[#8a3c64]">
                        FAQ
                    </p>
                    <h2 className="mt-7 w-full font-serif text-[48px] font-normal leading-[1.06] tracking-[-0.035em] text-[#632274] sm:text-[57px]">
                        Everything artists ask before signing in.
                    </h2>
                    <p className="mt-6 w-full text-[18px] font-medium leading-[1.55] text-[#8a3c64]">
                        Same dreamy gradients, glass shells, and polished
                        language from the auth flow carry through this support
                        section.
                    </p>
                </div>
                <div className="w-full">
                    {faqs.map((faq, index) => {
                        const isOpen = openIndex === index;
                        return (
                            <div
                                key={faq.question}
                                className="border-b border-[#efb7a7]"
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(index)}
                                    aria-expanded={isOpen}
                                    className="flex min-h-[104px] w-full items-center justify-between gap-8 text-left"
                                >
                                    <span className="font-serif text-[26px] font-normal leading-[1.15] tracking-[-0.02em] text-[#632274] sm:text-[31px]">
                                        {faq.question}
                                    </span>
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                                        <ChevronDown
                                            className={`h-[18px] w-[18px] transition-transform ${
                                                isOpen ? "rotate-180" : ""
                                            }`}
                                            strokeWidth={1.8}
                                            style={{ color: "#8a3c64" }}
                                        />
                                    </span>
                                </button>
                                {isOpen && (
                                    <div className="pb-8 pr-12 text-[17px] font-medium leading-[1.6] text-[#8a3c64]">
                                        {faq.answer}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
