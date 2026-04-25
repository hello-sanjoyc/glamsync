export const metadata = {
    title: "Terms of Service | GlamSync",
    description:
        "The rules that govern using GlamSync so artists can manage bookings confidently and securely.",
};

const termsSections = [
    {
        title: "Acceptance & Eligibility",
        details: [
            "By using GlamSync, you agree to these Terms and our Privacy Policy.",
            "You must be at least 18 years old and able to enter into a binding contract to use the service.",
            "If you use GlamSync on behalf of a company or team, you confirm you have authority to bind that entity.",
        ],
    },
    {
        title: "Accounts & Security",
        details: [
            "You are responsible for safeguarding your login credentials and for all activity under your account.",
            "Notify us immediately of any unauthorized access or suspected security incidents.",
            "We may suspend or terminate accounts that violate these Terms or pose security risks.",
        ],
    },
    {
        title: "Use of the Service",
        details: [
            "You may use GlamSync to manage bookings, clients, and related materials in compliance with applicable laws.",
            "You must not interfere with or disrupt the service, attempt to access another user’s data, or reverse engineer the platform.",
            "Uploads must respect intellectual property and privacy rights; do not store prohibited or harmful content.",
        ],
    },
    {
        title: "Billing & Subscriptions",
        details: [
            "Paid plans renew automatically unless cancelled before the renewal date.",
            "Fees are non-refundable except where required by law or explicitly stated otherwise.",
            "Taxes may apply based on your location and will be added when applicable.",
        ],
    },
    {
        title: "Your Content",
        details: [
            "You retain ownership of content you submit. You grant us a limited license to host, process, and display it to provide the service.",
            "You are responsible for obtaining rights to any third-party content you use in GlamSync.",
            "We may remove content that violates these Terms or applicable law.",
        ],
    },
    {
        title: "Service Changes & Availability",
        details: [
            "We may update, improve, or modify features; we will provide notice of material changes when reasonable.",
            "Occasional downtime may occur for maintenance or unforeseen issues; we work to minimize disruption.",
            "Beta or experimental features may be offered with different reliability or support levels.",
        ],
    },
    {
        title: "Disclaimers & Liability",
        details: [
            "GlamSync is provided on an “as is” and “as available” basis. We disclaim warranties to the fullest extent permitted by law.",
            "To the maximum extent allowed, our total liability for claims related to the service is limited to the amount you paid for the service in the preceding twelve months.",
            "Nothing in these Terms limits liability where prohibited by law.",
        ],
    },
    {
        title: "Termination",
        details: [
            "You may stop using GlamSync at any time and can request account deletion.",
            "We may suspend or terminate access if you breach these Terms, misuse the service, or create risk to other users.",
            "Upon termination, certain clauses that by nature should survive (e.g., payments owed, limitations of liability) will remain in effect.",
        ],
    },
    {
        title: "Governing Law & Disputes",
        details: [
            "These Terms are governed by the laws of the State of California, excluding conflict of law rules.",
            "Disputes will be resolved in the state or federal courts located in San Francisco County, California, unless otherwise required by law.",
            "You and GlamSync consent to the jurisdiction of these courts.",
        ],
    },
    {
        title: "Updates to These Terms",
        details: [
            "We may revise these Terms periodically. Material changes will be communicated through the product or by email.",
            "Continued use after changes take effect constitutes acceptance of the updated Terms.",
        ],
    },
];

export default function TermsOfServicePage() {
    return (
        <div className="relative overflow-hidden bg-gradient-to-b from-orange-50 via-white to-white text-slate-900">
            <div className="pointer-events-none absolute -left-28 top-10 h-64 w-64 rounded-[45%] bg-orange-200/60 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-[50%] bg-purple-200/60 blur-[120px]" />
            <div className="pointer-events-none absolute inset-x-1/2 bottom-0 h-40 w-2/3 -translate-x-1/2 rounded-[40%] bg-fuchsia-100/40 blur-3xl" />

            <div className="relative mx-auto w-4/5 max-w-5xl px-4 py-28 sm:px-6 lg:px-8">
                <div className="space-y-4 text-center">
                    <p className="text-xs uppercase tracking-[0.4em] text-purple-700">
                        Terms of Service
                    </p>
                    <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                        Ground rules that keep bookings smooth and secure.
                    </h1>
                    <p className="text-lg text-slate-600 sm:text-xl">
                        Please review these terms carefully. By using GlamSync,
                        you agree to the commitments and limitations outlined
                        below.
                    </p>
                    <div className="inline-flex items-center rounded-full border border-purple-200 bg-white/70 px-4 py-2 text-sm font-semibold text-purple-800 shadow-sm backdrop-blur">
                        Last updated: December 17, 2025
                    </div>
                </div>

                <div className="mt-12 grid gap-4 sm:grid-cols-3">
                    {[
                        "Use GlamSync responsibly and within the law.",
                        "Paid plans renew until cancelled; fees are generally non-refundable.",
                        "We may update the service; material changes are communicated.",
                    ].map((item) => (
                        <div
                            key={item}
                            className="rounded-2xl border border-orange-100 bg-white/80 p-5 text-sm text-slate-700 shadow-sm backdrop-blur"
                        >
                            {item}
                        </div>
                    ))}
                </div>

                <div className="mt-12 space-y-10">
                    {termsSections.map((section) => (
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
                                        <span className="mt-1 h-2 w-2 rounded-full bg-gradient-to-r from-orange-500 to-purple-500" />
                                        <span>{detail}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                <div className="mt-10 rounded-3xl border border-orange-100 bg-gradient-to-r from-orange-500 via-fuchsia-500 to-purple-600 p-[1px] shadow-lg">
                    <div className="h-full rounded-3xl bg-white/95 p-6 text-center text-slate-900 sm:p-8">
                        <h3 className="text-xl font-semibold">
                            Need clarity on a clause?
                        </h3>
                        <p className="mt-3 text-slate-700">
                            Email{" "}
                            <a
                                href="mailto:hello@glamsync.app"
                                className="font-semibold text-purple-700 underline decoration-orange-300 underline-offset-4"
                            >
                                hello@glamsync.app
                            </a>{" "}
                            with “Terms” in the subject line and we will get
                            back promptly.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
