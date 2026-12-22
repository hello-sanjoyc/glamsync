import { Star } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
export function TestimonialCard({ name, role, quote }: { name: string; role: string; quote: string }) { return <Card className="p-7"><div className="flex gap-1 text-[#d8953d]">{Array.from({ length: 5 }, (_, i) => <Star size={16} fill="currentColor" key={i}/>)}</div><blockquote className="font-editorial mt-5 min-h-32 text-xl leading-8">“{quote}”</blockquote><div className="mt-7 flex items-center gap-3"><Avatar name={name}/><span><strong className="block text-sm">{name}</strong><small className="text-plumMuted">{role}</small></span></div></Card>; }
