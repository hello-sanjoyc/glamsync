import { notFound } from "next/navigation";
import { renderOg, ogSize } from "@/lib/og";
import { FEATURE_PAGES } from "@/content/features";
export const alt = "GlamSync page preview";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const item = FEATURE_PAGES.find(value => value.slug === slug); if (!item) notFound(); return renderOg({ eyebrow: "GlamSync", title: item.title, subtitle: item.description, chip: "glamsync.app" }); }
