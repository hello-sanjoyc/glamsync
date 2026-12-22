import { renderOg, ogSize } from "@/lib/og";
export const alt = "GlamSync booking and studio software for makeup artists";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 86400;
export default function Image() { return renderOg(); }
