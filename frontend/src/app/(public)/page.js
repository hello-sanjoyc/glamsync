import Hero from "@/components/public/Hero";
import ScrollingText from "@/components/public/ScrollingText";
import Features from "@/components/public/Features";
import Pricing from "@/components/public/Pricing";
import FAQs from "@/components/public/FAQs";
import About from "@/components/public/About";

export default function HomePage() {
    return (
        <>
            <Hero />
            <ScrollingText />
            <Features />
            <Pricing />
            <FAQs />
            <About />
        </>
    );
}
