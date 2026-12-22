import { renderOg, ogSize } from "@/lib/og";
export const alt = 'Guides for makeup artists';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'Guides for makeup artists', subtitle: 'Practical answers for the business side.', chip: 'India-focused guides' }); }
