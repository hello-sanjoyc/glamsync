const base = process.env.SEO_BASE_URL || "http://localhost:3000";
const failures = [];
const pages = ["/", "/pricing", "/faq", "/features", "/features/online-booking", "/guides", "/guides/reduce-no-shows-makeup-artist", "/about", "/security", "/compare/glamsync-vs-booksy"];
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] || "";
const tags = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "gi"))].map(match => match[0]);
const meta = (html, key, type = "name") => tags(html, "meta").find(tag => attr(tag, type) === key);
const fail = (path, message) => failures.push(`${path}: ${message}`);
const local = (url) => new URL(new URL(url, base).pathname + new URL(url, base).search, base).toString();
async function response(path) { return fetch(new URL(path, base), { redirect: "manual" }); }
async function checkPage(path) {
  const res = await response(path);
  if (res.status !== 200) { fail(path, `HTTP ${res.status}`); return new Set(); }
  const html = await res.text();
  const title = html.match(/<title>(.*?)<\/title>/s)?.[1]?.replace(/&amp;/g, "&") || "";
  if (title.length < 30 || title.length > 60) fail(path, `title length ${title.length}: ${title}`);
  const description = attr(meta(html, "description") || "", "content");
  if (description.length < 70 || description.length > 160) fail(path, `description length ${description.length}`);
  const h1s = [...html.matchAll(/<h1\b/gi)].length;
  if (h1s !== 1) fail(path, `${h1s} h1 elements`);
  const canonical = attr(tags(html, "link").find(tag => attr(tag, "rel") === "canonical") || "", "href");
  if (!canonical.startsWith("https://glamsync.app/" ) && canonical !== "https://glamsync.app") fail(path, `invalid canonical ${canonical}`);
  for (const key of ["og:title", "og:description", "og:image", "og:url", "og:type", "og:site_name", "og:locale"]) if (!meta(html, key, "property")) fail(path, `missing ${key}`);
  if (attr(meta(html, "twitter:card") || "", "content") !== "summary_large_image") fail(path, "missing large Twitter card");
  const image = attr(meta(html, "og:image", "property") || "", "content");
  if (image) { const imageRes = await fetch(local(image)); const bytes = Buffer.from(await imageRes.arrayBuffer()); if (imageRes.status !== 200 || !imageRes.headers.get("content-type")?.startsWith("image/png")) fail(path, `OG image response ${imageRes.status}`); else if (bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) fail(path, "OG image dimensions differ from 1200×630"); else if (bytes.length > 300_000) fail(path, `OG image is ${bytes.length} bytes`); }
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => { try { return JSON.parse(match[1]); } catch { fail(path, "invalid JSON-LD"); return null; } }).filter(Boolean);
  if (!blocks.length) fail(path, "missing JSON-LD");
  const types = blocks.flatMap(block => (block["@graph"] || []).map(node => node["@type"]));
  for (const required of ["Organization", "WebSite", ...(path === "/" || path === "/pricing" ? ["SoftwareApplication"] : []), ...(path === "/" || path === "/faq" ? ["FAQPage"] : []), ...(path.startsWith("/guides/") ? ["Article"] : [])]) if (!types.includes(required)) fail(path, `missing ${required} schema`);
  if (path === "/faq" && !html.includes("What is GlamSync for makeup artists?")) fail(path, "FAQ answers absent from HTML");
  const hrefs = tags(html, "a").map(tag => attr(tag, "href"));
  if (hrefs.some(href => href.includes("?section="))) fail(path, "legacy ?section= link present");
  console.log(`OK ${path}: ${title.length} title chars, ${description.length} description chars, ${h1s} h1, ${types.length} schema nodes`);
  return new Set(hrefs.filter(href => href.startsWith("/")).map(href => new URL(href, base).pathname));
}
const links = new Set();
for (const path of pages) for (const href of await checkPage(path)) links.add(href);
const sitemap = await response("/sitemap.xml");
if (sitemap.status !== 200 || !sitemap.headers.get("content-type")?.includes("xml")) fail("/sitemap.xml", `HTTP ${sitemap.status}`);
else for (const [, url] of (await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)) links.add(new URL(url).pathname);
for (const path of links) { const result = await response(path); if (result.status !== 200) fail(path, `internal link HTTP ${result.status}`); }
for (const path of ["/robots.txt", "/llms.txt", "/manifest.webmanifest", "/opengraph-image", "/twitter-image"]) { const result = await response(path); if (result.status !== 200) fail(path, `HTTP ${result.status}`); }
for (const [section, expected] of [["features", "/#features"], ["pricing", "/pricing"], ["faqs", "/faq"]]) { const result = await response(`/?section=${section}`); const destination = new URL(result.headers.get("location") || "/", base); if (result.status !== 308 || `${destination.pathname}${destination.search}${destination.hash}` !== expected) fail(`?section=${section}`, `redirect ${result.status} → ${result.headers.get("location")}`); }
if (failures.length) { console.error(`SEO check failed (${failures.length}):\n${failures.join("\n")}`); process.exitCode = 1; } else console.log(`SEO check passed: ${pages.length} key pages and ${links.size} internal routes.`);
