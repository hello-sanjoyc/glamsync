import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { MobileMenu } from "./MobileMenu";

const links = [["Features", "/features"], ["Pricing", "/pricing"], ["Guides", "/guides"], ["FAQ", "/faq"], ["About", "/about"]];
export function PublicNavbar() {
  return <header className="sticky top-0 z-40 border-b border-[#efe4e6] bg-white/95 backdrop-blur-xl"><div className="container-page relative flex h-19 items-center justify-between gap-6"><Link href="/" className="flex items-center gap-2.5" aria-label="GlamSync Beauty Business Suite home"><span className="leading-none"><BrandLogo className="w-[174px] sm:w-[190px]" priority/><small className="mt-1 block pl-0.5 text-[9px] font-semibold uppercase tracking-[.21em] text-plumSoft">Beauty Business Suite</small></span></Link><nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">{links.map(([label, href]) => <Link key={href} href={href} className="text-sm font-medium text-charcoal transition hover:text-rosePrimary">{label}</Link>)}</nav><div className="hidden items-center gap-4 lg:flex"><Link href="/login" className="text-sm font-semibold hover:text-rosePrimary">Sign in</Link><Button href="/register?plan_id=professional&billing_cycle=monthly" className="!px-5 !py-2.5">Start Free Trial</Button></div><MobileMenu/></div></header>;
}
