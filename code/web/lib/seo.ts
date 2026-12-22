import type { Metadata } from "next";
import { SITE, absoluteUrl } from "./site";

export function pageMetadata(path: string, title: string, description: string, index = true, imagePath = "/opengraph-image"): Metadata {
  const defaultImage = imagePath === "/opengraph-image";
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, url: absoluteUrl(path), title, description, ...(defaultImage ? { images: [{ url: absoluteUrl(imagePath), width: 1200, height: 630, alt: `${title} | GlamSync` }] } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(defaultImage ? { images: [absoluteUrl(imagePath)] } : {}) },
  };
}
