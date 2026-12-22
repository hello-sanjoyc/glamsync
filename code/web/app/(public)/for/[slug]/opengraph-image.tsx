import { notFound } from "next/navigation";
import { renderOg, ogSize } from "@/lib/og";
import { AUDIENCES } from "@/content/audiences";
export const alt = "GlamSync page preview";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const item = AUDIENCES.find(value => value.slug === slug); if (!item) notFound(); return renderOg({ eyebrow: "GlamSync", title: item.title, subtitle: item.description, chip: "glamsync.app" }); }
