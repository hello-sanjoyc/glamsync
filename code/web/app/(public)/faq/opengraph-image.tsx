import { renderOg, ogSize } from "@/lib/og";
export const alt = 'Questions about GlamSync';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'Questions about GlamSync', subtitle: 'Clear answers for independent makeup artists.', chip: 'Bookings · Plans · Payments' }); }
