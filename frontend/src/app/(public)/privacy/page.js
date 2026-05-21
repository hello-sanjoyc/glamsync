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
        <div className="bg-[#fbf3ed] pt-[94px] text-[#250019]">
            <section className="border-b border-[#efb7a7]">
                <div className="mx-auto grid w-full max-w-[1416px] gap-10 px-8 py-16 lg:grid-cols-[0.9fr_0.55fr] lg:items-end lg:py-24">
                    <div>
                        <div className="mb-10 flex items-center gap-4 text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#e51669]">
                            <span className="h-px w-[46px] bg-[#e51669]" />
                            <span>Privacy Policy</span>
                        </div>
                        <h1 className="max-w-[890px] font-serif text-[48px] font-normal leading-[1.02] tracking-[-0.035em] text-[#632274] sm:text-[62px] lg:text-[72px]">
                            Your clients trust you. You can trust how we handle
                            their data.
                        </h1>
                        <p className="mt-10 max-w-[820px] text-[19px] font-medium leading-[1.55] text-[#8a3c64] sm:text-[21px]">
                            We built GlamSync to keep sensitive glam details
                            organized and protected. This page explains what we
                            collect, why we collect it, and the choices
                            available to you.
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
                            We do not sell personal information, and we give you
                            options to access, export, or delete your data.
                        </p>
                    </aside>
                </div>
            </section>

            <section className="mx-auto w-full max-w-[1416px] px-8 py-16">
                <div className="grid border-l border-t border-[#efb7a7] md:grid-cols-3">
                    {[
                        "We do not sell your personal information.",
                        "You can request export or deletion of your data.",
                        "Security and reliability are continually improved.",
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
                    {policySections.map((section) => (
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
                            Questions or requests?
                        </h3>
                        <p className="text-[17px] font-medium leading-[1.55] text-[#f9ded3]">
                            Contact us anytime at{" "}
                            <a
                                href="mailto:hello@glamsync.app"
                                className="font-semibold text-white underline decoration-[#e51669] underline-offset-4"
                            >
                                hello@glamsync.app
                            </a>{" "}
                            with “Privacy” in the subject line and we will
                            respond promptly.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
