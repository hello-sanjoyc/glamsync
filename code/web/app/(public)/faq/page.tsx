import { ContentShell } from "@/components/public/ContentShell";
import { JsonLd } from "@/components/json-ld";
import { FAQS } from "@/content/faq";
import { breadcrumbNode, faqNode, graph } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
    "/faq",
    "GlamSync FAQ for Makeup Artists",
    "Answers about GlamSync plans, booking workflows, reminders, invoicing and the frontend demo. Read verified product details and open questions.",
    true,
    "/faq/opengraph-image",
);
const categories = [...new Set(FAQS.map((item) => item.category))];
export default function FAQPage() {
    return (
        <>
            <JsonLd
                data={graph(
                    faqNode(),
                    breadcrumbNode([
                        { name: "Home", path: "/" },
                        { name: "FAQ", path: "/faq" },
                    ]),
                )}
            />
            <ContentShell
                eyebrow="Frequently asked questions"
                title="Answers before you get started"
                intro="GlamSync is booking and studio software for independent makeup artists in India. These answers separate published product facts from details that still need confirmation."
                breadcrumbs={[{ label: "FAQ", href: "/faq" }]}
                related={[
                    { label: "Pricing", href: "/pricing" },
                    { label: "Security", href: "/security" },
                ]}
            >
                {categories.map((category) => (
                    <section key={category}>
                        <h2>{category}</h2>
                        <p>
                            Find the practical details for this part of the
                            GlamSync experience below.
                        </p>
                        <div className="mt-5 space-y-3">
                            {FAQS.filter(
                                (item) => item.category === category,
                            ).map((item) => (
                                <details
                                    key={item.question}
                                    className="rounded-2xl border border-[#eedfe5] bg-white p-5"
                                >
                                    <summary className="cursor-pointer font-semibold text-charcoal">
                                        {item.question}
                                    </summary>
                                    <p className="mt-3">{item.answer}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                ))}
            </ContentShell>
        </>
    );
}
