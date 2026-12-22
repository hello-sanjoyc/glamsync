import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";
import { FEATURE_PAGES } from "@/content/features";
import { AUDIENCES } from "@/content/audiences";
import { GUIDES } from "@/content/guides";
import { COMPARISONS } from "@/content/comparisons";

// Fixed editorial dates; update a route's date only when its content changes.
const pages = [
  ["/", "2026-11-30", 1], ["/pricing", "2026-11-30", 0.9], ["/faq", "2026-11-30", 0.8],
  ["/features", "2026-11-30", 0.8], ["/about", "2026-11-30", 0.6], ["/security", "2026-11-30", 0.5],
  ["/guides", "2026-11-30", 0.7], ["/compare", "2026-11-30", 0.5],
] as const;
export default function sitemap(): MetadataRoute.Sitemap { return [
  ...pages.map(([path, date, priority]) => ({ url: absoluteUrl(path), lastModified: new Date(`${date}T00:00:00.000Z`), priority })),
  ...FEATURE_PAGES.map(item => ({ url: absoluteUrl(`/features/${item.slug}`), lastModified: new Date("2026-11-30T00:00:00.000Z"), priority: 0.6 })),
  ...AUDIENCES.map(item => ({ url: absoluteUrl(`/for/${item.slug}`), lastModified: new Date("2026-11-30T00:00:00.000Z"), priority: 0.6 })),
  ...GUIDES.map(item => ({ url: absoluteUrl(`/guides/${item.slug}`), lastModified: new Date(`${item.updated}T00:00:00.000Z`), priority: 0.6 })),
  ...COMPARISONS.map(item => ({ url: absoluteUrl(`/compare/${item.slug}`), lastModified: new Date("2026-11-30T00:00:00.000Z"), priority: 0.4 })),
]; }
