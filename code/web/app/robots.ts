import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const agents = ["*", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Claude-SearchBot", "Google-Extended", "Applebot-Extended"];
  return { rules: agents.map(userAgent => ({ userAgent, allow: "/", disallow: "/api/" })), sitemap: `${SITE.url}/sitemap.xml`, host: SITE.url };
}
