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
        <section
            id="about"
            className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-50"
        >
            <div className="pointer-events-none absolute -left-12 top-16 h-72 w-72 rounded-[45%] bg-gradient-to-br from-purple-200 via-fuchsia-100 to-white opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-24 h-80 w-80 rounded-[50%] bg-gradient-to-br from-amber-100 via-white to-pink-100 opacity-70 blur-[160px]" />
            <div className="pointer-events-none absolute inset-x-1/3 bottom-10 hidden h-64 rounded-[45%] bg-gradient-to-br from-sky-100 via-white to-purple-100 opacity-70 blur-[130px] lg:block" />

            <div className="relative mx-auto w-5/6 px-4 py-28 sm:px-6 lg:px-8">
                <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.45em] text-slate-400">
                        Why BeautiCal
                    </p>
                    <h2 className="mt-4 text-4xl font-semibold text-slate-900">
                        Makeup scheduling that feels as refined as your
                        artistry.
                    </h2>
                    <p className="mt-4 text-base text-slate-600">
                        The same glow from the login/register experience carries
                        into operations: gradients, glass, and purposeful motion
                        that keep clients inspired and teams synchronized.
                    </p>
                </div>

                <div className="mt-14 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                    <article className="space-y-6 rounded-[32px] border border-slate-100 bg-white/90 p-8 text-left shadow-2xl backdrop-blur">
                        <p className="text-lg text-slate-700">
                            BeautiCal emerged from artists spending more time
                            juggling calendars than crafting iconic looks. We
                            set out to mirror the luxury of in-studio
                            experiences inside software so every click feels
                            curated.
                        </p>
                        <p className="text-lg text-slate-700">
                            Whether you lead a bridal collective, manage agency
                            rosters, or consult across continents, BeautiCal
                            keeps prep notes, kit hygiene, payments, and clients
                            synced in one dreamy command center.
                        </p>
                        <div className="grid gap-4 sm:grid-cols-3">
                            {stats.map((stat) => (
                                <div
                                    key={stat.label}
                                    className="rounded-[24px] bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 p-4 text-white shadow-lg"
                                >
                                    <p className="text-3xl font-semibold">
                                        {stat.value}
                                    </p>
                                    <p className="text-xs uppercase tracking-[0.35em] text-white/80">
                                        {stat.label}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </article>

                    <aside className="space-y-4">
                        {highlights.map((item) => (
                            <div
                                key={item.title}
                                className="rounded-[28px] border border-white/40 bg-white/80 p-6 text-left shadow-xl backdrop-blur"
                            >
                                <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                                    {item.title}
                                </p>
                                <p className="mt-3 text-base text-slate-700">
                                    {item.copy}
                                </p>
                            </div>
                        ))}
                        <div className="rounded-[28px] bg-gradient-to-br from-purple-600 via-fuchsia-500 to-orange-400 p-6 text-white shadow-2xl">
                            <p className="text-xs uppercase tracking-[0.35em] text-white/70">
                                Community promise
                            </p>
                            <p className="mt-3 text-lg font-semibold">
                                We co-build every release with working artists
                                so the product always honors real kits, real
                                clients, real glam.
                            </p>
                            <p className="mt-4 text-sm text-white/80">
                                Join our beta salons and get early access to
                                look-library sharing, wholesale restock
                                tracking, and more.
                            </p>
                        </div>
                    </aside>
                </div>
            </div>
        </section>
    );
}
