import { renderOg, ogSize } from "@/lib/og";
export const alt = 'GlamSync features';
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg({ eyebrow: "GlamSync", title: 'GlamSync features', subtitle: 'Bookings, clients, invoices and a portfolio.', chip: 'One studio workspace' }); }
