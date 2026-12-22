import { renderOg, ogSize } from "@/lib/og";
export const alt = 'Compare booking software';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'Compare booking software', subtitle: 'Dated, source-linked comparisons for artists.', chip: 'Choose with context' }); }
