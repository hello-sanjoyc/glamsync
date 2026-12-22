import { renderOg, ogSize } from "@/lib/og";
export const alt = 'About GlamSync';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'About GlamSync', subtitle: 'Studio software built around independent artists.', chip: 'Made for makeup artists' }); }
