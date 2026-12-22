import Image from "next/image";
import { DashboardMockup } from "./DashboardMockup";

export type ProductShotName = "booking-calendar" | "client-profile" | "invoice" | "portfolio";
// TODO(owner): Add reviewed WebP screenshots under public/screens/ and set these paths.
const screens: Record<ProductShotName, string> = { "booking-calendar": "", "client-profile": "", invoice: "", portfolio: "" };
export function ProductShot({ name, alt, priority = false }: { name: ProductShotName; alt: string; priority?: boolean }) { const src = screens[name]; return src ? <Image src={src} alt={alt} width={1200} height={760} priority={priority} className="h-auto w-full rounded-2xl border border-[#eadce2] soft-shadow"/> : <div role="img" aria-label={`${alt} — interface illustration`}><DashboardMockup className="w-full"/></div>; }
export function ProductVideo({ src, poster, captions }: { src?: string; poster?: string; captions?: string }) { if (!src || !poster || !captions) return null; return <video controls preload="none" poster={poster} className="w-full rounded-2xl"><source src={src} type="video/mp4"/><track kind="captions" src={captions} srcLang="en" label="English" default/></video>; }
