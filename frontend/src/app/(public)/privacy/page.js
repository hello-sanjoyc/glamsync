export const metadata = {
    title: "Privacy Policy | GlamSync",
    description:
        "How GlamSync collects, uses, and protects information for artists and their clients.",
};

const policySections = [
    {
        title: "Information We Collect",
        details: [
            "Account details such as your name, email address, and authentication data to keep your workspace secure.",
            "Workspace content including bookings, briefs, client notes, and uploaded files that you choose to store in GlamSync.",
            "Usage and device data (e.g., browser type, IP address, and interactions) to improve reliability and performance.",
            "Payment information is processed by our payment providers; we do not store full card numbers on our systems.",
        ],
    },
    {
        title: "How We Use Information",
        details: [
            "To provide and maintain the GlamSync platform, including scheduling, communications, and collaboration features.",
            "To personalize your experience, surface relevant reminders, and suggest helpful workflows.",
            "To monitor performance, prevent fraud or abuse, and troubleshoot product issues.",
            "To communicate service updates, security alerts, and important changes to this policy.",
        ],
    },
    {
        title: "Sharing & Disclosure",
        details: [
            "We do not sell your personal information.",
            "We share data with service providers that support infrastructure, communications, analytics, and payments under strict confidentiality and security obligations.",
            "We may disclose information if required by law or to protect the rights, safety, and security of our users or the platform.",
            "If ownership of GlamSync changes, we will notify you and ensure your data continues to be protected.",
        ],
    },
    {
        title: "Data Retention & Security",
        details: [
            "Data is retained while your account is active or as needed to provide services and meet legal obligations.",
            "You can request deletion of your account and associated personal information, subject to limited legal requirements.",
            "We employ administrative, technical, and physical safeguards to protect data against unauthorized access or misuse.",
            "While no system is perfectly secure, we continually improve our security controls and monitoring.",
        ],
    },
    {
        title: "Your Rights & Choices",
        details: [
            "Access, update, or export your account information from your profile or by contacting us.",
            "Request deletion of your personal data; we will remove information unless retention is required by law.",
            "Manage marketing communications by adjusting your preferences or using unsubscribe links in emails.",
            "Reach out with questions about how your information is handled or to exercise your privacy rights.",
        ],
    },
];

export default function PrivacyPolicyPage() {
    return (
        <div className="relative overflow-hidden bg-gradient-to-b from-purple-50 via-white to-white text-slate-900">
            <div className="pointer-events-none absolute -left-28 top-10 h-64 w-64 rounded-[45%] bg-fuchsia-200/60 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-[50%] bg-purple-200/60 blur-[120px]" />
            <div className="pointer-events-none absolute inset-x-1/2 bottom-0 h-40 w-2/3 -translate-x-1/2 rounded-[40%] bg-orange-100/40 blur-3xl" />

            <div className="relative mx-auto w-4/5 max-w-5xl px-4 py-28 sm:px-6 lg:px-8">
                <div className="space-y-4 text-center">
                    <p className="text-xs uppercase tracking-[0.4em] text-purple-700">
                        Privacy Policy
                    </p>
                    <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                        Your clients trust you. You can trust how we handle
                        their data.
                    </h1>
                    <p className="text-lg text-slate-600 sm:text-xl">
                        We built GlamSync to keep sensitive glam details
                        organized and protected. This page explains what we
                        collect, why we collect it, and the choices available to
                        you.
                    </p>
                    <div className="inline-flex items-center rounded-full border border-purple-200 bg-white/70 px-4 py-2 text-sm font-semibold text-purple-800 shadow-sm backdrop-blur">
                        Last updated: December 17, 2025
                    </div>
                </div>

                <div className="mt-12 grid gap-4 sm:grid-cols-3">
                    {[
                        "We do not sell your personal information.",
                        "You can request export or deletion of your data.",
                        "Security and reliability are continually improved.",
                    ].map((item) => (
                        <div
                            key={item}
                            className="rounded-2xl border border-purple-100 bg-white/80 p-5 text-sm text-slate-700 shadow-sm backdrop-blur"
                        >
                            {item}
                        </div>
                    ))}
                </div>

                <div className="mt-12 space-y-10">
                    {policySections.map((section) => (
                        <section
                            key={section.title}
                            className="rounded-3xl border border-slate-100 bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8"
                        >
                            <h2 className="text-2xl font-semibold text-slate-900">
                                {section.title}
                            </h2>
                            <ul className="mt-4 space-y-3 text-slate-700">
                                {section.details.map((detail) => (
                                    <li
                                        key={detail}
                                        className="flex gap-3 leading-relaxed"
                                    >
                                        <span className="mt-1 h-2 w-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500" />
                                        <span>{detail}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                <div className="mt-10 rounded-3xl border border-purple-100 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-orange-400 p-[1px] shadow-lg">
                    <div className="h-full rounded-3xl bg-white/95 p-6 text-center text-slate-900 sm:p-8">
                        <h3 className="text-xl font-semibold">
                            Questions or requests?
                        </h3>
                        <p className="mt-3 text-slate-700">
                            Contact us anytime at{" "}
                            <a
                                href="mailto:hello@glamsync.app"
                                className="font-semibold text-purple-700 underline decoration-purple-300 underline-offset-4"
                            >
                                hello@glamsync.app
                            </a>{" "}
                            with “Privacy” in the subject line and we will
                            respond promptly.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
