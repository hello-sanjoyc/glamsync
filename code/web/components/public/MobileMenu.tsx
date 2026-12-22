"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

const links = [["Features", "/features"], ["Pricing", "/pricing"], ["Guides", "/guides"], ["FAQ", "/faq"], ["About", "/about"]];
export function MobileMenu() { const [open, setOpen] = useState(false); return <div className="lg:hidden"><button className="rounded-lg p-2" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>{open && <nav id="mobile-navigation" aria-label="Mobile navigation" className="absolute left-0 right-0 top-full flex flex-col gap-1 border-t border-[#f1e8ea] bg-white px-5 py-4 shadow-lg">{links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm hover:bg-blush">{label}</Link>)}<Link href="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm">Sign in</Link><Button href="/register?plan_id=professional&billing_cycle=monthly" className="mt-2">Start Free Trial</Button></nav>}</div>; }
