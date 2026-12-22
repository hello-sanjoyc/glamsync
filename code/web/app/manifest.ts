import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
export default function manifest(): MetadataRoute.Manifest { return { name: "GlamSync — Beauty Business Suite", short_name: "GlamSync", description: SITE.description, start_url: "/", display: "standalone", background_color: SITE.backgroundColor, theme_color: SITE.themeColor, icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }, { src: "/apple-icon.png", sizes: "180x180", type: "image/png" }] }; }
