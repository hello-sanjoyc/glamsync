import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE } from "./site";

export type OgProps = { eyebrow?: string; title?: string; subtitle?: string; chip?: string };
export const ogSize = { width: 1200, height: 630 } as const;
export async function renderOg({ eyebrow = "Studio software for makeup artists", title = SITE.tagline, subtitle = "Booking, client CRM, invoicing and portfolio in one place.", chip = "₹499/month · 2 months free" }: OgProps = {}) {
  const [serif, sans, sansBold, logo] = await Promise.all([
    readFile(path.join(process.cwd(), "assets/fonts/PlayfairDisplay-SemiBold.ttf")),
    readFile(path.join(process.cwd(), "assets/fonts/Inter-Regular.ttf")),
    readFile(path.join(process.cwd(), "assets/fonts/Inter-SemiBold.ttf")),
    readFile(path.join(process.cwd(), "public/assets/images/logo.png")),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 68, position: "relative", overflow: "hidden", flexDirection: "column", background: "#fbf3ed", color: "#632274", fontFamily: "Inter" }}>
      <div style={{ position: "absolute", width: 510, height: 510, right: -130, top: -175, borderRadius: 999, background: "#f7c6d9", opacity: .75 }} />
      <div style={{ position: "absolute", width: 430, height: 430, right: -190, bottom: -225, borderRadius: 999, background: "#ddc7ed", opacity: .7 }} />
      {/* ImageResponse renders native image elements; next/image is not supported here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoSrc} width={219} height={48} alt="" style={{ objectFit: "contain" }} />
      <div style={{ display: "flex", marginTop: 76, color: "#8a3c64", fontSize: 20, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase" }}>{eyebrow}</div>
      <div style={{ display: "flex", maxWidth: 930, marginTop: 14, fontFamily: "Playfair", fontSize: title.length > 48 ? 58 : 68, fontWeight: 600, lineHeight: 1.09, letterSpacing: -2 }}>{title}</div>
      <div style={{ display: "flex", maxWidth: 810, marginTop: 24, color: "#8a3c64", fontSize: 25, lineHeight: 1.35 }}>{subtitle}</div>
      <div style={{ display: "flex", position: "absolute", left: 68, bottom: 55, borderRadius: 999, background: "#fff", padding: "12px 19px", color: "#8a3c64", fontSize: 18, fontWeight: 600 }}>{chip}</div>
      <div style={{ display: "flex", position: "absolute", right: 68, bottom: 66, color: "#632274", fontSize: 18, fontWeight: 600 }}>glamsync.app</div>
    </div>,
    { ...ogSize, fonts: [{ name: "Playfair", data: serif, weight: 600 }, { name: "Inter", data: sans, weight: 400 }, { name: "Inter", data: sansBold, weight: 600 }] },
  );
}
