import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";
import localFont from "next/font/local";
import Script from "next/script";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
    metadataBase: new URL(SITE.url),
    title: { default: SITE.title, template: "%s | GlamSync" },
    description: SITE.description,
    applicationName: SITE.name,
    authors: [{ name: SITE.name, url: SITE.url }],
    creator: SITE.name,
    publisher: SITE.name,
    category: "business",
    alternates: { canonical: "/" },
    robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, url: SITE.url, title: SITE.title, description: SITE.description, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "GlamSync studio software" }] },
    twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description, images: ["/twitter-image"] },
    formatDetection: { telephone: false },
    manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: SITE.themeColor };
const playfair = localFont({ src: "../assets/fonts/PlayfairDisplay-SemiBold.ttf", variable: "--font-playfair", display: "swap", preload: true });
const playfairItalic = localFont({ src: "../assets/fonts/PlayfairDisplay-Italic-Regular-Latin.woff2", variable: "--font-playfair-italic", display: "swap", preload: false, weight: "400", style: "italic" });

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang={SITE.language}>
            <body className={`${playfair.variable} ${playfairItalic.variable}`}>
                <a className="skip-link" href="#main-content">Skip to content</a>
                <Providers>{children}</Providers>
                {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN && <Script defer data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} src="https://plausible.io/js/script.js" strategy="afterInteractive"/>}
            </body>
        </html>
    );
}
