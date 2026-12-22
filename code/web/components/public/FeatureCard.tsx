import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
export function FeatureCard({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) { return <Card className="group p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl"><div className="mb-7 flex h-12 w-12 items-center justify-center rounded-xl bg-[#fae7ed] text-rosePrimary"><Icon size={23}/></div><div className="flex items-start justify-between gap-3"><h3 className="font-editorial text-xl font-bold">{title}</h3><ArrowUpRight size={18} className="text-[#bcaab2] transition group-hover:text-rosePrimary"/></div><p className="mt-3 text-sm leading-6 text-plumMuted">{description}</p></Card>; }
