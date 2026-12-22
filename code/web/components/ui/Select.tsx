import type { SelectHTMLAttributes } from "react";
export function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) { return <select className={`rounded-xl border border-[#e8dce0] bg-white px-3 py-2.5 text-sm text-charcoal outline-none focus:border-rosePrimary ${className}`} {...props} />; }
