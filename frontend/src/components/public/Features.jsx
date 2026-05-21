import {
    CalendarDays,
    Camera,
    Megaphone,
    Package,
    Receipt,
    UsersRound,
} from "lucide-react";

const features = [
    {
        title: "Smart bookings",
        copy: "Online booking, calendar sync — so clients book faster and your schedule stays clean.",
        icon: CalendarDays,
        className: "h-[250px]",
    },
    {
        title: "Client CRM",
        copy: "Store client profiles, skin notes, allergies, shades, formulas, preferences, and past looks in one organized place.",
        icon: UsersRound,
        className: "lg:col-span-2 h-[250px]",
    },
    {
        title: "Invoicing & payments",
        copy: "Send branded invoices, and accept payments without chasing clients manually.",
        icon: Receipt,
        className: "h-[250px]",
    },
    {
        title: "Auto reminders",
        copy: "Reduce no-shows with smart appointment reminders, and follow-up messages.",
        icon: Camera,
        className: "h-[250px]",
    },
    {
        title: "Editorial portfolio",
        copy: "Showcase your best bridal, and event looks in a polished SEO-ready gallery that turns visitors into bookings.",
        icon: Camera,
        className: "h-[250px]",
    },
    {
        title: "Marketing on autopilot",
        copy: "Send birthday offers, post-service follow-ups, review requests, win-back campaigns, and SMS/email promotions automatically.",
        icon: Megaphone,
        className: "lg:col-span-2 h-[250px]",
    },
    {
        title: "Inventory & kit",
        copy: "Track shades, batch numbers, expiry dates, and low-stock products so your kit is always job-ready.",
        icon: Package,
        className: "h-[250px]",
    },
];

export default function Features() {
    return (
        <section id="features" className="overflow-hidden bg-[#fbf3ed]">
            <div className="mx-auto w-full max-w-[1416px] px-8 py-[94px] lg:pb-[124px]">
                <div className="grid w-full gap-10 lg:grid-cols-[700px_420px] lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[13px] font-semibold uppercase leading-none tracking-[0.34em] text-[#8a3c64]">
                            The studio, reimagined
                        </p>
                        <h2 className="mt-[30px] max-w-[700px] font-serif text-[48px] font-normal leading-[1.05] tracking-[-0.035em] text-[#632274] sm:text-[57px]">
                            Everything your studio
                            <br />
                            needs, &mdash;{" "}
                            <span className="italic">
                                nothing it doesn&apos;t.
                            </span>
                        </h2>
                    </div>
                    <p className="max-w-[420px] translate-y-[-2px] text-[18px] font-medium leading-[1.55] text-[#8a3c64]">
                        We talked to four hundred independent artists. They
                        asked for fewer tabs, fewer no-shows, and more time at
                        the chair. Visage is that answer &mdash; six pillars,
                        one calm interface.
                    </p>
                </div>

                <div className="mt-[78px] grid w-full border-l border-t border-[#efb7a7] md:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ title, copy, icon: Icon, className }) => (
                        <article
                            key={title}
                            className={`group flex flex-col border-b border-r border-[#efb7a7] px-[46px] py-[45px] transition-colors duration-300 hover:bg-[#f8e9e1] ${className}`}
                        >
                            <div className="flex items-center">
                                <Icon
                                    className="!h-[25px] !w-[25px] shrink-0 !text-[#250019] transition-colors duration-300 group-hover:!text-[#632274]"
                                    color="currentColor"
                                    fill="none"
                                    strokeWidth={1.55}
                                    stroke="currentColor"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    style={{
                                        display: "block",
                                        height: "25px",
                                        width: "25px",
                                    }}
                                />
                                <h3 className="ml-4 font-serif text-[26px] font-normal leading-none tracking-[-0.02em] text-[#250019] transition-colors duration-300 group-hover:text-[#632274]">
                                    {title}
                                </h3>
                            </div>
                            <p className=" pt-8 text-[18px] font-medium leading-[1.45] text-[#8a3c64] transition-colors duration-300 group-hover:text-[#8a3c64]">
                                {copy}
                            </p>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
