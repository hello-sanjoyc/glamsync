import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; variant?: "primary" | "outline" | "ghost"; href?: string; className?: string };
export function Button({ children, variant = "primary", href, className = "", ...props }: Props) {
  const style = `inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rosePrimary disabled:opacity-50 ${variant === "primary" ? "rose-gradient text-white shadow-[0_10px_22px_rgba(179,72,112,.22)] hover:brightness-105" : variant === "outline" ? "border border-rosePrimary/30 bg-white text-roseDark hover:bg-blush" : "text-charcoal hover:bg-blush"} ${className}`;
  if (href) return <Link href={href} className={style}>{children}</Link>;
  return <button className={style} {...props}>{children}</button>;
}
