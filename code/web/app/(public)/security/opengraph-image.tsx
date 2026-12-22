import { renderOg, ogSize } from "@/lib/og";
export const alt = 'Security and data handling';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'Security and data handling', subtitle: 'What this frontend can and cannot verify.', chip: 'Transparent by design' }); }
