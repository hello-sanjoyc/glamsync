import { writeFile } from "node:fs/promises";
const base = process.env.SEO_BASE_URL || "http://localhost:3000";
const response = await fetch(new URL("/opengraph-image", base));
if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) throw new Error(`OG image returned ${response.status}`);
const bytes = Buffer.from(await response.arrayBuffer());
if (bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) throw new Error("Unexpected OG image size");
await writeFile("public/og-default.png", bytes);
console.log(`Saved public/og-default.png (${bytes.length} bytes)`);
