import { FAQSection, FinalCTA, PricingSection } from "@/components/public/PublicSections";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbNode, faqNode, graph, softwareNode } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { FAQS } from "@/content/faq";
export const metadata = pageMetadata("/pricing", "Pricing for Makeup Artists", "GlamSync's single Professional plan: ₹499/month in INR, 2 months free to start, or ₹4,999/year. Unlimited bookings and services, with every tool included.", true, "/pricing/opengraph-image");
export default function PricingPage() { return <><JsonLd data={graph(softwareNode(), faqNode(FAQS.slice(0, 5)), breadcrumbNode([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }]))}/><div className="container-page pt-14 text-center"><p className="text-xs font-bold uppercase tracking-[.18em] text-rosePrimary">GlamSync plan</p><h1 className="font-editorial mt-3 text-4xl md:text-5xl">Pricing for makeup artists</h1><p className="mx-auto mt-4 max-w-2xl text-plumMuted">One Professional plan, priced in INR, with everything a studio needs included.</p></div><PricingSection compact/><FAQSection limit={5}/><FinalCTA/></>; }
