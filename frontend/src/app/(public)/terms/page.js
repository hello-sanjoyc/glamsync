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
        <div className="bg-[#fbf3ed] pt-[94px] text-[#250019]">
            <section className="border-b border-[#efb7a7]">
                <div className="mx-auto grid w-full max-w-[1416px] gap-10 px-8 py-16 lg:grid-cols-[0.9fr_0.55fr] lg:items-end lg:py-24">
                    <div>
                        <div className="mb-10 flex items-center gap-4 text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#e51669]">
                            <span className="h-px w-[46px] bg-[#e51669]" />
                            <span>Terms of Service</span>
                        </div>
                        <h1 className="max-w-[890px] font-serif text-[48px] font-normal leading-[1.02] tracking-[-0.035em] text-[#632274] sm:text-[62px] lg:text-[72px]">
                            Ground rules that keep bookings smooth and secure.
                        </h1>
                        <p className="mt-10 max-w-[820px] text-[19px] font-medium leading-[1.55] text-[#8a3c64] sm:text-[21px]">
                            Please review these terms carefully. By using
                            GlamSync, you agree to the commitments and
                            limitations outlined below.
                        </p>
                    </div>

                    <aside className="border border-[#efb7a7] bg-[#f9ded3] p-8">
                        <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#8a3c64]">
                            Last updated
                        </p>
                        <p className="mt-5 font-serif text-[36px] font-normal leading-none tracking-[-0.03em] text-[#632274]">
                            May 21, 2026
                        </p>
                        <div className="mt-7 h-px bg-[#efb7a7]" />
                        <p className="mt-7 text-[16px] font-medium leading-[1.5] text-[#8a3c64]">
                            Use GlamSync responsibly, keep billing expectations
                            clear, and follow the rules that protect every
                            workspace.
                        </p>
                    </aside>
                </div>
            </section>

            <section className="mx-auto w-full max-w-[1416px] px-8 py-16 lg:py-24">
                <div className="grid border-l border-t border-[#efb7a7] md:grid-cols-3">
                    {[
                        "Use GlamSync responsibly and within the law.",
                        "Paid plans renew until cancelled; fees are generally non-refundable.",
                        "We may update the service; material changes are communicated.",
                    ].map((item) => (
                        <div
                            key={item}
                            className="min-h-[60px] border-b border-r border-[#efb7a7] bg-[#fbf3ed] p-8 text-[18px] font-medium leading-[1.45] text-[#632274]"
                        >
                            {item}
                        </div>
                    ))}
                </div>

                <div className="mt-16 grid border-l border-t border-[#efb7a7] lg:grid-cols-2">
                    {termsSections.map((section) => (
                        <section
                            key={section.title}
                            className="border-b border-r border-[#efb7a7] bg-[#fbf3ed] p-8 transition-colors hover:bg-[#f8e9e1] lg:p-10"
                        >
                            <h2 className="font-serif text-[34px] font-normal leading-none tracking-[-0.02em] text-[#250019]">
                                {section.title}
                            </h2>
                            <ul className="mt-8 space-y-5 text-[16px] font-medium leading-[1.55] text-[#8a3c64]">
                                {section.details.map((detail) => (
                                    <li key={detail} className="flex gap-4">
                                        <span className="mt-[0.72em] h-px w-8 shrink-0 bg-[#e51669]" />
                                        <span>{detail}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                <div className="mt-16 border border-[#efb7a7] bg-[#410825] p-8 text-white lg:p-10">
                    <div className="grid gap-6 lg:grid-cols-[0.65fr_1fr] lg:items-center">
                        <h3 className="font-serif text-[36px] font-normal leading-[1.05] tracking-[-0.025em] text-white">
                            Need clarity on a clause?
                        </h3>
                        <p className="text-[17px] font-medium leading-[1.55] text-[#f9ded3]">
                            Email{" "}
                            <a
                                href="mailto:hello@glamsync.app"
                                className="font-semibold text-white underline decoration-[#e51669] underline-offset-4"
                            >
                                hello@glamsync.app
                            </a>{" "}
                            with “Terms” in the subject line and we will get
                            back promptly.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
