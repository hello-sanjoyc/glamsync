import { FAQS } from "@/content/faq";
import { PLAN, planHref } from "./pricing";
import { SITE, absoluteUrl } from "./site";

const orgId = `${SITE.url}/#organization`;
const webId = `${SITE.url}/#website`;
const softwareId = `${SITE.url}/#software`;
export function baseGraph() {
  const sameAs = Object.values(SITE.social).filter(Boolean);
  return [
    { "@type": "Organization", "@id": orgId, name: SITE.name, url: SITE.url, logo: { "@type": "ImageObject", url: absoluteUrl("/assets/images/logo.png") }, email: SITE.email, ...(sameAs.length ? { sameAs } : {}), ...(SITE.company.legalName ? { legalName: SITE.company.legalName } : {}), ...(SITE.company.address ? { address: SITE.company.address } : {}) },
    { "@type": "WebSite", "@id": webId, name: SITE.name, url: SITE.url, inLanguage: SITE.language, publisher: { "@id": orgId } },
  ];
}
export function softwareNode() { return { "@type": "SoftwareApplication", "@id": softwareId, name: SITE.name, url: SITE.url, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: SITE.description, publisher: { "@id": orgId }, featureList: ["Online booking", "Client CRM", "Invoicing", "Portfolio", "Automatic reminders"], offers: { "@type": "Offer", name: PLAN.name, price: PLAN.monthlyPrice, priceCurrency: "INR", priceSpecification: { "@type": "UnitPriceSpecification", price: PLAN.monthlyPrice, priceCurrency: "INR", unitText: "MONTH" }, url: absoluteUrl(planHref()), availability: "https://schema.org/InStock" } }; }
export function faqNode(items = FAQS) { return { "@type": "FAQPage", "@id": `${SITE.url}/#faq`, mainEntity: items.filter(item => item.schemaEligible).map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) }; }
export function breadcrumbNode(items: { name: string; path: string }[]) { return { "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absoluteUrl(item.path) })) }; }
export function articleNode(item: { slug: string; title: string; description: string; date: string; updated: string }) { const url = absoluteUrl(`/guides/${item.slug}`); return { "@type": "Article", "@id": `${url}#article`, headline: item.title, description: item.description, datePublished: item.date, dateModified: item.updated, inLanguage: SITE.language, author: { "@id": orgId }, publisher: { "@id": orgId }, image: absoluteUrl("/opengraph-image"), mainEntityOfPage: url }; }
export function graph(...nodes: Record<string, unknown>[]) { return { "@context": "https://schema.org", "@graph": [...baseGraph(), ...nodes] }; }
