import Link from "next/link";

export default function LeftPanel() {
    return (
        <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-purple-700 via-fuchsia-500 to-orange-400 p-8 text-white shadow-2xl">
            <div className="absolute inset-y-0 right-0 w-56 rounded-full bg-white/20 blur-3xl" />
            <div className="relative space-y-6">
                <p className="text-xs uppercase tracking-[0.4em] text-white/70">
                    Artist onboarding
                </p>
                <h1 className="text-4xl font-semibold leading-tight">
                    Turn every glam session into a signature experience.
                </h1>
                <p className="text-sm text-white/80">
                    Build custom look books, share kit care guides, and keep bridal
                    briefs organized in one luxurious portal designed for modern
                    makeup artists.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                    {["Look library", "Prep guides", "Kit tracking", "Client chat"].map(
                        (item) => (
                            <div
                                key={item}
                                className="rounded-3xl border border-white/20 bg-white/10 px-4 py-3 text-sm backdrop-blur"
                            >
                                {item}
                            </div>
                        )
                    )}
                </div>

                <div className="rounded-[28px] bg-white/15 p-5 backdrop-blur">
                    <p className="text-xs uppercase tracking-[0.35em] text-white/70">
                        artists this week
                    </p>
                    <div className="mt-2 flex items-baseline gap-3">
                        <span className="text-4xl font-semibold">320+</span>
                        <span className="text-sm text-white/80">
                            signed up to manage bookings & moodboards
                        </span>
                    </div>
                </div>

                <p className="text-sm text-white/90">
                    Already have an account?
                    <Link
                        href="/login"
                        className="ml-2 inline-flex items-center font-semibold underline"
                    >
                        Login here
                    </Link>
                </p>
            </div>
        </section>
    );
}
