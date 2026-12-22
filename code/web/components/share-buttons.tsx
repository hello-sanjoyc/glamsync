"use client";
import { useState, useSyncExternalStore } from "react";
import { Copy, Share2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

type Props = { url: string; title: string; text?: string };
const subscribe = () => () => {};
export function ShareButtons({ url, title, text = title }: Props) {
  const canShare = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const [copied, setCopied] = useState(false);
  const withUtm = (channel: string) => { const parsed = new URL(url); parsed.searchParams.set("utm_source", "share"); parsed.searchParams.set("utm_medium", channel); parsed.searchParams.set("utm_campaign", parsed.pathname === "/" ? "home" : parsed.pathname.slice(1).replaceAll("/", "-")); return parsed.toString(); };
  const links = [
    { label: "WhatsApp", short: "WA", href: `https://wa.me/?text=${encodeURIComponent(`${text} ${withUtm("whatsapp")}`)}` },
    { label: "LinkedIn", short: "in", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(withUtm("linkedin"))}` },
    { label: "X", short: "X", href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(withUtm("x"))}` },
    { label: "Facebook", short: "f", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(withUtm("facebook"))}` },
    { label: "Email", short: "@", href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n${withUtm("email")}`)}` },
  ];
  async function copy() { try { await navigator.clipboard.writeText(withUtm("copy")); setCopied(true); trackEvent("share_click", { channel: "copy" }); window.setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); } }
  async function nativeShare() { try { await navigator.share({ title, text, url: withUtm("native") }); trackEvent("share_click", { channel: "native" }); } catch { /* User cancelled the share sheet. */ } }
  return <div aria-label="Share this page" className="flex flex-wrap items-center gap-2"><span className="mr-1 text-xs font-semibold text-plumMuted">Share</span>{canShare && <button type="button" onClick={nativeShare} aria-label="Share with your device" className="flex min-h-11 items-center gap-2 rounded-full bg-rosePrimary px-4 text-xs font-semibold text-white"><Share2 size={15}/>Share</button>}<a href={links[0].href} onClick={() => trackEvent("share_click", { channel: "whatsapp" })} aria-label="Share on WhatsApp" target="_blank" rel="noopener noreferrer" className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#e9d9e1] bg-white text-xs font-bold text-roseDark"><span aria-hidden="true">WA</span></a><button type="button" onClick={copy} aria-label="Copy link" className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#e9d9e1] bg-white text-roseDark"><Copy size={16}/></button>{links.slice(1).map(link => <a key={link.label} href={link.href} onClick={() => trackEvent("share_click", { channel: link.label.toLowerCase() })} aria-label={`Share on ${link.label}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#e9d9e1] bg-white text-xs font-bold text-roseDark"><span aria-hidden="true">{link.short}</span></a>)}<span role="status" aria-live="polite" className="min-w-12 text-xs text-roseDark">{copied ? "Copied" : ""}</span></div>;
}
