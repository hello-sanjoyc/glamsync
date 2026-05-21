const highlights = [
    {
        title: "Artist-first DNA",
        copy: "Built with full-time MUAs who run bridal, editorial, and celebrity calendars",
    },
    {
        title: "Luxury UX",
        copy: "Glass panels, dreamy gradients, and kit-safe workflows echo across every screen",
    },
    {
        title: "Global-ready",
        copy: "Multi-currency billing, SMS reminders, and assistant permissions for teams",
    },
];

const stats = [
    { label: "Artists onboarded", value: "2.5k+" },
    { label: "Bookings processed", value: "140k" },
    { label: "Avg. no-show drop", value: "38%" },
];

export default function About() {
    return (
        <section id="about" className="overflow-hidden bg-[#fbf3ed]">
            <div className="mx-auto w-full max-w-[1416px] px-8 py-24 lg:py-[112px]">
                <div className="grid gap-10 lg:grid-cols-[760px_420px] lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-[#8a3c64]">
                            Why GlamSync
                        </p>
                        <h2 className="mt-7 max-w-[760px] font-serif text-[48px] font-normal leading-[1.06] tracking-[-0.035em] text-[#632274] sm:text-[57px]">
                            Makeup scheduling that feels as refined as your
                            artistry.
                        </h2>
                    </div>
                    <p className="max-w-[420px] text-[18px] font-medium leading-[1.55] text-[#8a3c64]">
                        The same glow from the login/register experience carries
                        into operations: gradients, glass, and purposeful motion
                        that keep clients inspired and teams synchronized.
                    </p>
                </div>

                <div className="mt-[78px] grid border-l border-t border-[#efb7a7] lg:grid-cols-[1.25fr_0.75fr]">
                    <article className="border-b border-r border-[#efb7a7] p-10 lg:p-[48px]">
                        <div className="max-w-[760px] space-y-6">
                            <p className="text-[20px] font-medium leading-[1.55] text-[#8a3c64]">
                                GlamSync emerged from artists spending more time
                                juggling calendars than crafting iconic looks.
                                We set out to mirror the luxury of in-studio
                                experiences inside software so every click feels
                                curated.
                            </p>
                            <p className="text-[20px] font-medium leading-[1.55] text-[#8a3c64]">
                                Whether you lead a bridal collective, manage
                                agency rosters, or consult across continents,
                                GlamSync keeps prep notes, kit hygiene,
                                payments, and clients synced in one dreamy
                                command center.
                            </p>
                        </div>
                        <div className="mt-16 grid border-l border-t border-[#efb7a7] sm:grid-cols-3">
                            {stats.map((stat) => (
                                <div
                                    key={stat.label}
                                    className="border-b border-r border-[#efb7a7] p-6"
                                >
                                    <p className="font-serif text-[42px] font-normal leading-none tracking-[-0.04em] text-[#632274]">
                                        {stat.value}
                                    </p>
                                    <p className="mt-4 text-[11px] font-semibold uppercase leading-[1.5] tracking-[0.26em] text-[#8a3c64]">
                                        {stat.label}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </article>

                    <aside className="grid">
                        {highlights.map((item) => (
                            <div
                                key={item.title}
                                className="min-h-[196px] border-b border-r border-[#efb7a7] p-10 lg:p-[48px]"
                            >
                                <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-[#8a3c64]">
                                    {item.title}
                                </p>
                                <p className="mt-6 text-[18px] font-medium leading-[1.5] text-[#8a3c64]">
                                    {item.copy}
                                </p>
                            </div>
                        ))}
                    </aside>
                </div>

                <div className="bg-[#410825] p-10 text-white lg:min-h-[360px] lg:p-[48px]">
                    <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-white/70">
                        Community promise
                    </p>
                    <p className="mt-8 max-w-[1220px] font-serif text-[31px] font-normal leading-[1.15] tracking-[-0.02em] lg:text-[36px]">
                        We co-build every release with working artists so the
                        product always honors real kits, real clients, real
                        glam.
                    </p>
                    <p className="mt-24 max-w-[900px] text-[16px] font-medium leading-[1.55] text-white/70 lg:mt-28">
                        Join our beta salons and get early access to
                        look-library sharing, wholesale restock tracking, and
                        more.
                    </p>
                </div>
            </div>
        </section>
    );
}
