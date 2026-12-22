import type { HTMLAttributes } from "react";
export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) { return <div className={`rounded-2xl border border-[#eee4e6] bg-white shadow-[0_8px_30px_rgba(67,33,49,.035)] ${className}`} {...props} />; }
