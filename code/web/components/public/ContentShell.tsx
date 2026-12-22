import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ContentShell({
    eyebrow,
    title,
    intro,
    updated = "30 November 2026",
    breadcrumbs,
    children,
    related = [],
}: {
    eyebrow: string;
    title: string;
    intro: string;
    updated?: string;
    breadcrumbs: { label: string; href: string }[];
    children: React.ReactNode;
    related?: { label: string; href: string }[];
}) {
    return (
        <article className="bg-[#fffaf9]">
            <div className="container-page max-w-5xl py-14 md:py-20">
                <nav
                    aria-label="Breadcrumb"
                    className="mb-8 flex flex-wrap items-center gap-1 text-xs text-plumSoft"
                >
                    <Link href="/" className="hover:text-rosePrimary">
                        Home
                    </Link>
                    {breadcrumbs.map((item) => (
                        <span
                            key={item.href}
                            className="flex items-center gap-1"
                        >
                            <ChevronRight size={12} />
                            <Link
                                href={item.href}
                                className="hover:text-rosePrimary"
                            >
                                {item.label}
                            </Link>
                        </span>
                    ))}
                </nav>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                    {eyebrow}
                </p>
                <h1 className="font-editorial mt-4 max-w-4xl text-4xl leading-tight md:text-6xl">
                    {title}
                </h1>
                <p className="mt-6 max-w-3xl text-lg leading-8 text-plumMuted">
                    {intro}
                </p>
                <p className="mt-5 text-xs text-plumSoft">
                    Last updated: {updated}
                </p>
                <div className="content-prose mt-12 max-w-3xl">{children}</div>
                {related.length > 0 && (
                    <aside className="mt-14 border-t border-[#eedfe5] pt-7">
                        <h2 className="font-editorial text-2xl">
                            Related reading
                        </h2>
                        <div className="mt-4 flex flex-wrap gap-3">
                            {related.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="inline-flex items-center gap-1 rounded-full border border-[#ead8df] bg-white px-4 py-2 text-sm text-roseDark hover:bg-blush"
                                >
                                    {item.label}
                                    <ArrowRight size={13} />
                                </Link>
                            ))}
                        </div>
                    </aside>
                )}
                <div className="mt-14 rounded-3xl bg-[#f8e8ee] p-7 md:p-9">
                    <h2 className="font-editorial text-3xl">
                        See how GlamSync fits your day
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-plumMuted">
                        Explore the workspace for bookings, clients and studio
                        records before choosing a plan.
                    </p>
                    <Button href="/book-demo" className="mt-5">
                        Book a demo <ArrowRight size={16} />
                    </Button>
                </div>
            </div>
        </article>
    );
}
