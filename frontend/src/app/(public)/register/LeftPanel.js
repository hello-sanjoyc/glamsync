import Link from "next/link";

export default function LeftPanel() {
    return (
        <section className="border border-[#efb7a7] bg-[#410825] p-8 text-white lg:p-10">
            <div className="mb-10 flex items-center gap-4 text-[13px] font-semibold uppercase leading-none tracking-[0.32em] text-[#f9ded3]">
                <span className="h-px w-[46px] bg-[#e51669]" />
                <span>Artist onboarding</span>
            </div>
            <h1 className="font-serif text-[44px] font-normal leading-[1.04] tracking-[-0.035em] text-white sm:text-[56px]">
                Turn every glam session into a signature experience.
            </h1>
            <p className="mt-10 text-[18px] font-medium leading-[1.55] text-[#f9ded3]">
                Build client records, manage bookings, send invoices, and keep
                studio operations in one focused GlamSync workspace.
            </p>

            <div className="mt-12 grid border-l border-t border-[#8a3c64] sm:grid-cols-2">
                {["Smart bookings", "Client CRM", "Kit tracking", "Invoices"].map(
                    (item) => (
                        <div
                            key={item}
                            className="border-b border-r border-[#8a3c64] px-5 py-4 text-[15px] font-semibold text-[#f9ded3]"
                        >
                            {item}
                        </div>
                    ),
                )}
            </div>

            <div className="mt-10 border border-[#8a3c64] p-6">
                <p className="text-[12px] font-semibold uppercase tracking-[0.32em] text-[#f9ded3]">
                    Artists this week
                </p>
                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                    <span className="font-serif text-[46px] font-normal leading-none text-white">
                        320+
                    </span>
                    <span className="max-w-[260px] text-[15px] font-medium leading-[1.45] text-[#f9ded3]">
                        signed up to manage bookings and client workflows
                    </span>
                </div>
            </div>

            <p className="mt-10 text-[16px] font-medium text-[#f9ded3]">
                Already have an account?
                <Link
                    href="/login"
                    className="ml-2 inline-flex items-center font-semibold text-white underline decoration-[#e51669] underline-offset-4"
                >
                    Login here
                </Link>
            </p>
        </section>
    );
}
