import { renderOg, ogSize } from "@/lib/og";
export const alt = 'Pricing for makeup artists';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'Pricing for makeup artists', subtitle: 'One Professional plan, everything included.', chip: '₹499/month · 2 months free' }); }
