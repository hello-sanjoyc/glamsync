import { HeroSection } from "@/components/public/HeroSection";
import { AboutSection, CapabilitiesMarquee, DashboardHighlight, FAQSection, FeaturesSection, FinalCTA, HowItWorks, PricingSection, TestimonialsSection } from "@/components/public/PublicSections";
import { JsonLd } from "@/components/json-ld";
import { faqNode, graph, softwareNode } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
export const metadata = pageMetadata("/", SITE.title, SITE.description);
export default function HomePage() { return <><JsonLd data={graph(softwareNode(), faqNode())}/><HeroSection/><CapabilitiesMarquee/><FeaturesSection/><HowItWorks/><DashboardHighlight/><TestimonialsSection/><PricingSection/><FAQSection/><AboutSection/><FinalCTA/></>; }
