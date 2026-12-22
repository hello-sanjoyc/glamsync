# TASK: Make glamsync.app rank for SEO, AEO and GEO, with a professional SaaS look, Open Graph / social share system and trust signals

You are working in the GlamSync web repository (Next.js App Router, React, Tailwind, Turbopack; deployed at https://glamsync.app). GlamSync is booking, client CRM, invoicing and portfolio software for **solo makeup artists** (primary market: India, prices in INR; secondary: international).

Work autonomously, in phases, committing after each phase. Do not stop to ask questions unless a decision is irreversible. Where a fact is unknown, **do not invent it**: leave a clearly marked `TODO(owner)` and report it at the end.

---

## 0. Ground rules

0. **Package manager: use `pnpm` only.** Use `pnpm install`, `pnpm add <pkg>`, `pnpm add -D <pkg>`, `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, and `pnpm exec <bin>` / `pnpm dlx <bin>` instead of `npx`. Never run `npm` or `yarn`, and never create or commit `package-lock.json` or `yarn.lock`. Keep `pnpm-lock.yaml` up to date and committed. If the repo has no `pnpm-lock.yaml`, run `pnpm import` (if a `package-lock.json` exists) or `pnpm install`, delete the old lockfile, and set `"packageManager": "pnpm@<current version>"` in `package.json`. Update any CI, Dockerfile, Vercel/Netlify config or README commands that still reference npm. Prefer adding as few new dependencies as possible; the OG image, sitemap, robots and manifest need none (`next/og` is built into Next.js).
1. **First, explore the repo.** Detect the Next.js version, router type, styling, fonts (`next/font`, Playfair Display is used), where the homepage lives, how the `/register?plan_id=…&billing_cycle=…` flow reads its params, and how pricing/plans are defined. Write a short plan before editing.
2. **Never fabricate** statistics, testimonials, customer logos, ratings, review counts, awards, addresses or legal names. Anything unverified must be gated behind a `verified` flag or omitted (see 7.2). **Never emit `aggregateRating` or `Review` schema** unless real, visible, sourced reviews exist.
3. **Do not change** auth, billing, registration logic, API routes or the database. Only read them to wire links correctly.
4. Keep the existing visual identity: background `#fbf3ed`, purple `#632274`, pink `#e51669`, muted plum `#8a3c64`, Playfair Display serif headlines. Improve it, don't redesign it.
5. Server-render everything that matters for crawlers. Content, headings, nav links, FAQ answers and JSON-LD must be present in the **initial HTML** (verify with `curl`, not the browser).
6. Language/locale: Indian English (`en-IN`) everywhere. Use one spelling convention (British/Indian: "personalised", "organise"). `<html lang="en-IN">`, `og:locale = en_IN`.
7. Create `lib/site.ts` as the single source of truth and import it everywhere:

```ts
export const SITE = {
  name: "GlamSync",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://glamsync.app",
  tagline: "Run the artistry, we'll run the business.",
  title: "GlamSync: Booking & Studio Software for Makeup Artists",
  description:
    "Booking, client CRM, invoicing and portfolio for solo makeup artists in India. Plans from ₹299/month, 30-day free trial, no commission.",
  email: "hello@glamsync.app",
  locale: "en_IN",
  themeColor: "#632274",
  // TODO(owner): fill in real profiles. Omit empty ones from JSON-LD sameAs.
  social: { instagram: "", linkedin: "", youtube: "", x: "", facebook: "" },
  // TODO(owner): legal entity, address, GSTIN, shown in footer + Organization schema only if provided.
  company: { legalName: "", address: "", gstin: "" },
} as const;
```

---

## Phase 1: Copy and bug fixes (do first)

Fix on the homepage (and anywhere else they appear):

- Replace every **"Visage"** with **GlamSync**.
- "six pillars" vs seven feature cards: change copy to "seven pillars" (or reduce cards); keep them consistent.
- Remove designer-leakage copy, replacing with real benefits:
  - "Save 20% with annual billing and keep the same glow you feel on the login/register pages." → "Save 20% when you pay annually. Cancel anytime."
  - "Same dreamy gradients, glass shells, and polished language from the auth flow carry through this support section." → "Straight answers to what artists ask before they start."
  - "The same glow from the login/register experience carries into operations: gradients, glass…" → rewrite as a benefit-led sentence about keeping bookings, payments and client notes in one place.
  - "Luxury UX / Glass panels, dreamy gradients…" → "Designed for the chair: fast on a phone, clear for your clients."
- Fix the H2 "Everything your studio needs, — nothing it doesn't." (stray comma-dash).
- Badges: keep **one** "Most popular" badge, on Professional. Remove "Popular choice", "Most loved", "Featured", "Premium choice".
- Remove "The most powerful…" superlatives from meta and body.
- **Hero CTAs** are `<button>`s with no action. Make them `<Link>`s:
  - "Start free trial" → `/register?plan_id=professional&billing_cycle=monthly&trial=true` (first confirm how `/register` consumes params; do not break it; if `trial` isn't supported, omit it and tell me).
  - "See how it works" → `#how-it-works`. Add a real "How it works" section (3 steps: set up services and availability → share your booking link → get booked, reminded and paid) plus a slot for a product video/screenshot.
- **Billing toggle**: the plan CTAs hardcode `billing_cycle=monthly`. Make Monthly/Annual state drive the CTA hrefs and displayed prices. Show annual price as "₹X/month, billed yearly" computed from constants with the stated 20% discount. First check which `billing_cycle` values the backend accepts; if annual isn't supported, keep the toggle disabled-with-note and report it.
- **Pricing facts to flag, not change**: Starter allows 3 bookings/month and Professional 10. Keep as is, but list it under "Owner decisions" in your final report as likely too restrictive for the positioning. Make limits visible in a comparison table.
- Add a short "No credit card required" line near the trial CTA **only if** the register flow truly doesn't require a card; otherwise skip.

## Phase 2: Technical SEO foundation

Use the Metadata API (`export const metadata` / `generateMetadata`). Define `metadataBase: new URL(SITE.url)`.

1. **Root metadata** (`app/layout.tsx`):
   - `title: { default: SITE.title, template: "%s | GlamSync" }`, `description: SITE.description`
   - `applicationName`, `authors`, `creator`, `publisher`, `category: "business"`
   - `alternates: { canonical: "/" }`
   - `robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }`
   - `openGraph`: `type: "website"`, `siteName`, `locale: "en_IN"`, `url`, `title`, `description`, images auto-wired from `opengraph-image` (Phase 3)
   - `twitter: { card: "summary_large_image", title, description }`
   - `viewport.themeColor`
   - `formatDetection: { telephone: false }`
2. Every page must export its own unique `title`, `description` and `alternates.canonical` (self-referencing, no query strings).
3. **`app/robots.ts`**: allow `*`; explicitly allow `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Claude-SearchBot`, `Google-Extended`, `Applebot-Extended`, `CCBot` is optional (default: allow); disallow `/api/` and any authenticated app routes (detect them, e.g. `/dashboard`). Set `sitemap: ${SITE.url}/sitemap.xml` and `host`.
   - **Do not** disallow pages you mark `noindex` (crawlers must see the tag). Mark `/register`, `/login`, `/forgot-password`, `/dashboard/*` with `robots: { index: false, follow: false }` metadata instead.
4. **`app/sitemap.ts`**: only indexable URLs. Use real, fixed `lastModified` dates per page (a constant map or file mtime), **not** `new Date()` on every build. Include `changeFrequency`/`priority` sparingly.
5. **Kill `?section=` URLs.** Navigation becomes `/#features`, `/#pricing` etc. on the homepage, or the real pages from Phase 5. In `next.config`, add permanent redirects from `/?section=features|pricing|faqs` → the new destinations using `has: [{ type: "query", key: "section", value: "…" }]`.
6. **Header must be server-rendered.** The raw HTML currently has an empty `<div>` where the header should be and a `BAILOUT_TO_CLIENT_SIDE_RENDERING` template (probably `useSearchParams` without Suspense or a client-only header). Move the nav into a server component so the links exist in the first response. Keep only interactive parts (mobile menu, scroll state) as small client islands.
7. **Heading structure**: one `<h1>`; real `<h2>` for every section ("Features", "How it works", "Pricing", "FAQ", "Why GlamSync"); `<h3>` for cards. Convert styled `<div>` kickers to `<p>`.
   - **H1** (visible, contains the category and brand intent): kicker "Booking & studio software for makeup artists" as a `<span>` inside the `<h1>`, followed by the tagline "Run the *artistry*, we'll run the *business*." Keep the current look.
8. **Images**: use `next/image` with explicit `width/height`, `priority` on the hero, WebP/AVIF. Hero alt: "Makeup artist applying bridal makeup to a client" (or whatever is truthful for the photo). Logo alt: "GlamSync". Decorative images get `alt=""`.
9. Add `/favicon.ico` plus `app/icon.png` (512), `app/apple-icon.png` (180) generated from the logo, and `app/manifest.ts` (`name`, `short_name`, `theme_color #632274`, `background_color #fbf3ed`, icons).
10. Add `public/humans.txt` and `public/.well-known/security.txt` (contact = `SITE.email`) if trivial. Skip if unsure.

## Phase 3: Open Graph, Twitter and share system

### 3.1 Dynamic OG images with `next/og`

- Create `app/opengraph-image.tsx` and `app/twitter-image.tsx` (the latter re-exports the former). Export `alt`, `size = { width: 1200, height: 630 }`, `contentType = "image/png"`.
- Create `lib/og.tsx` with a reusable `renderOg({ eyebrow, title, subtitle, chip })` helper so every page type can have its own card with the same brand layout.
- **Fonts**: bundle a local Playfair Display TTF (e.g. `assets/fonts/PlayfairDisplay-SemiBold.ttf`) and an Inter/Geist-like sans TTF; read with `fs`/`fetch(new URL(..., import.meta.url))`. **Do not fetch fonts from the network at runtime.**
- **Logo**: read `public/logo.png` and embed as a data URI.
- **Layout (1200×630)**: background `#fbf3ed`, soft pink/purple radial glow in the corner, left-aligned logo top-left, big serif headline in `#632274` with one word in italic `#e51669`, subtitle in `#8a3c64`, a pill chip bottom-left, e.g. "From ₹299/month · 30-day free trial", and "glamsync.app" bottom-right. Keep safe margins of at least 64px; text must stay legible when cropped to a 1:1 or 1.91:1 preview (WhatsApp, LinkedIn).
- **Default card copy**: eyebrow "Studio software for makeup artists"; title "Run the artistry, we'll run the business."; subtitle "Booking, client CRM, invoicing and portfolio in one place."
- Per-page variants (Phase 5): pass the page title/subtitle; for blog posts add reading time and date. Use `generateImageMetadata` or per-route `opengraph-image.tsx`.
- If public artist pages exist (booking page, portfolio such as `/book/[slug]` or `/[artist]`), add `generateMetadata` + dynamic OG with the artist's name, city and portfolio cover image. If they don't exist, skip and say so in the report.
- Cache correctly (`export const revalidate = 86400` for static cards). Image weight under 300 KB.
- Also write the static fallback `public/og-default.png` (1200×630) produced from the same renderer (a small script in `scripts/generate-og.ts`) for places that don't support dynamic routes.

### 3.2 Share UI component

Create `components/share-buttons.tsx` (client component, tiny):

- Props: `url`, `title`, `text?`.
- Buttons, in this order (Indian audience, WhatsApp first): **WhatsApp** (`https://wa.me/?text=<text + url>`), **Copy link** (clipboard API with "Copied" toast, `aria-live="polite"`), **LinkedIn** (`https://www.linkedin.com/sharing/share-offsite/?url=`), **X** (`https://twitter.com/intent/tweet?text=&url=`), **Facebook** (`https://www.facebook.com/sharer/sharer.php?u=`), **Email** (`mailto:?subject=&body=`).
- If `navigator.share` exists, show a primary **Share** button that calls it and fall back to the list otherwise.
- All links `target="_blank" rel="noopener noreferrer"`, with `aria-label`s, 44px touch targets, keyboard accessible, consistent with brand styling.
- Append `utm_source=share&utm_medium=<channel>&utm_campaign=<page>` to the shared URL.
- Render it on every guide/blog post (below title and at the end) and on comparison pages. On the homepage add one low-key "Share GlamSync" in the footer.
- Add a "Copy your booking link" pattern later only if public artist pages exist (skip otherwise).

### 3.3 Verify the previews

Add `scripts/check-seo.mjs` (Node, no deps, run against a local `next start` or a deployed URL) that fetches pages and asserts: `<title>` 30–60 chars, meta description 70–160 chars, one `<h1>`, canonical present and absolute, `og:title|description|image|url|type|site_name|locale`, `og:image` returns 200 `image/png` at 1200×630, `twitter:card=summary_large_image`, JSON-LD blocks parse and have the expected `@type`s, no `?section=` links, FAQ answers present in HTML, every internal link returns 200. Fail with a non-zero exit code. Add a `check:seo` script to `package.json` and run it with `pnpm check:seo`.
Manual validators to list in the report (cannot be automated): Facebook Sharing Debugger, LinkedIn Post Inspector, WhatsApp link preview, Google Rich Results Test, Schema.org validator.

## Phase 4: Structured data (JSON-LD)

Create `components/json-ld.tsx` that renders `<script type="application/ld+json">` with safe serialisation (`JSON.stringify(data).replace(/</g, "\\u003c")`). Render server-side. Use one `@graph` per page with stable `@id`s (`${SITE.url}/#organization`, `#website`, `#software`).

- **Organization** (site-wide): `name`, `url`, `logo` (ImageObject, absolute URL), `email`, `sameAs` (only non-empty social URLs), `legalName`/`address` only if provided in `SITE.company`.
- **WebSite**: `name`, `url`, `inLanguage: "en-IN"`, `publisher` → Organization. No SearchAction unless a site search exists.
- **SoftwareApplication** (homepage + pricing): `applicationCategory: "BusinessApplication"`, `operatingSystem: "Web, iOS, Android"` (**only the platforms that really exist**), `description`, `offers`: an `Offer` per plan, each with `name`, `price` (299 / 999 / 1999), `priceCurrency: "INR"`, `priceSpecification` (unitText `MONTH`), `url` (the register link), `availability: InStock`. `featureList` from the real feature cards. No ratings.
- **FAQPage** (homepage FAQ section and `/faq`): built from the same data array that renders the visible FAQ. Only include questions whose answers are final and visible on the page.
- **BreadcrumbList** on every inner page.
- **Article/BlogPosting** on guides: `headline`, `datePublished`, `dateModified`, `author` (Person or Organization), `image` (OG url), `mainEntityOfPage`.
- **HowTo** only for step-by-step guides that genuinely are.
- Validate every block with a unit script (parse + required fields).

## Phase 5: Information architecture and new indexable pages

Convert the one-pager into a site. Each page is server-rendered, has a unique title, meta description, canonical, H1, 600–1,200 words of **useful, specific, non-repetitive content**, breadcrumbs, a primary CTA, related links, a "Last updated" date and its own OG image. Use only facts available in the repo, pricing constants and homepage copy. For anything else, write cautious, true, generic copy and add `TODO(owner)`.

- `/features` (overview) and `/features/online-booking`, `/features/client-crm`, `/features/invoicing-payments`, `/features/automatic-reminders`, `/features/portfolio`, `/features/inventory-kit`. Only for features that actually exist in the product.
- `/pricing` (plan comparison table, annual/monthly toggle, FAQ about billing, Offer schema).
- `/faq` (all questions, grouped, with FAQPage schema).
- `/about` (what GlamSync is and why; founder/company details only if provided in `SITE.company`).
- `/security` (honest summary: what is stored, where it's hosted, encryption in transit; add `TODO(owner)` for anything unverified).
- `/for/bridal-makeup-artists`, `/for/freelance-makeup-artists`, `/for/makeup-studios`.
- `/compare/glamsync-vs-vagaro`, `/compare/glamsync-vs-booksy`, `/compare/glamsync-vs-glossgenius`: **fair, factual** comparison tables. Compare only things you can verify from the competitors' public pricing pages; mark each row with "as of <month year>" and add `TODO(owner): verify`. No disparagement and no unverifiable claims.
- `/guides` hub plus an MDX or file-based content system (`content/guides/*.mdx` with frontmatter: title, description, date, updated, author, tags) and starter posts, each with a direct answer in the first 50 words:
  1. "How to reduce no-shows as a makeup artist (7 tactics that work)"
  2. "How much to charge for bridal makeup in India" (be careful; use ranges, state assumptions, no invented stats)
  3. "Makeup artist deposit and cancellation policy template" (copy-paste template)
  4. "What to include in a makeup artist contract" (with a disclaimer that it isn't legal advice)
  5. "GST and invoicing basics for freelance makeup artists in India" (general info, link to official sources, not tax advice)
- Footer: About, Contact, Security, Guides, Pricing, FAQ, Privacy, Terms, social links from `SITE.social` (only non-empty), copyright with legal name if provided. Add a "Product" / "Resources" / "Company" column layout.
- Header: Features (dropdown or link), Pricing, Guides, FAQ, Log in, **Start free trial** (primary button).

## Phase 6: AEO / GEO content patterns

1. **FAQ answers must be in the HTML.** Use `<details><summary>` (works without JS) or a server-rendered accordion. Write all 15 answers, each 40–90 words, self-contained, quotable, starting with the direct answer. Use only known facts (30-day free trial, three plans with ₹299/₹999/₹1999, 20% annual discount, upgrade/downgrade, no commission). For answers needing facts you don't have (payment options, security details, data retention, what happens after non-renewal), write a conservative placeholder and mark `TODO(owner)`; **exclude those from the FAQPage JSON-LD** until confirmed.
2. **Answer-first structure**: every H2 on content pages is followed by a 1–2 sentence direct answer, then details. Use short paragraphs, bulleted lists, comparison tables, and definitions ("GlamSync is…").
3. **Entity clarity**: one consistent description of GlamSync (what it is, who it is for, where, price from) reused in hero, About, meta, schema and `llms.txt`.
4. **`public/llms.txt`** (plain Markdown, 20–60 lines; low cost, unproven impact, so don't over-invest): H1 name, one-paragraph summary, then sections linking to Features, Pricing, FAQ, Guides, Compare, About, Security with one-line descriptions. Also `public/llms-full.txt` only if cheap (concatenated markdown of key pages). Serve as `text/plain; charset=utf-8`.
5. **Freshness**: visible "Last updated: <date>" on pricing, FAQ and guides, matched by `dateModified`.
6. **Proof** (see 7.2) must be sourced and dated to be citable.
7. Add `rel="nofollow"` only where appropriate; link out to official sources (RBI/UPI/GST portals etc.) in guides where relevant, since citations to authoritative sources improve trust.

## Phase 7: Professional SaaS look and trust

1. **Product visuals.** Replace the HTML-text dashboard mockup with a real product screenshot component (`<ProductShot src alt />`) supporting light-weight WebP images from `public/screens/`. Provide 3–4 slots: booking calendar, client profile, invoice, portfolio. Keep the current mockup as a fallback if no images exist yet, and list the missing assets under "Owner TODO". Add a `<video>` slot (poster, `preload="none"`, captions) for "See how it works".
2. **Proof system.** Create `content/proof.ts`:
   ```ts
   export const STATS = [ /* { value, label, source, asOf, verified } */ ];
   export const TESTIMONIALS = [ /* { quote, name, role, city, instagram, photo, verified } */ ];
   export const LOGOS = [ /* { name, src, href } */ ];
   ```
   Render a stat/testimonial/logo **only if** `verified: true` and `source`/`asOf` exist. Seed with the current claims ("2.5k+ artists", "140k bookings", "38% avg. no-show drop", "400 independent artists") as `verified: false` so they are hidden until the owner supplies evidence, and list them in the report. Add a "Testimonials" section scaffold that stays hidden while empty.
3. **Solo-artist positioning**: change hero subcopy from "all-in-one studio platform" to: "GlamSync is booking and studio software built for independent makeup artists: a booking link for your Instagram bio, deposits and UPI payments, automatic reminders, client records and invoices, all in one place." Only claim features that exist.
4. **Pricing UX**: three cards plus a full comparison table; one highlighted plan; annual toggle with computed savings; "Need enterprise?" retained; a "Cancel anytime" note; currency note (INR; international billing wording must match reality, so soften "Global-ready" if multi-currency isn't live).
5. **Trust bar** under the hero: three small, true items (e.g., "30-day free trial", "No commission", "Built for makeup artists"), plus payment/security badges only if real.
6. **Consistency**: the `/register` and `/login` pages should share logo, fonts and colours, and carry `noindex`.
7. **Accessibility**: WCAG AA contrast (check pink `#e51669` and plum `#8a3c64` text on `#fbf3ed`; adjust shades as needed), visible `:focus-visible` rings, skip-to-content link, `prefers-reduced-motion` respected, labels on all controls, landmark roles (`header/nav/main/footer`), proper `aria-expanded` on menus.
8. **Cookie/analytics notice** only if analytics that require consent are added.

## Phase 8: Performance (Core Web Vitals)

- Targets (mobile, Lighthouse): Performance ≥ 90, **SEO 100, Accessibility ≥ 95, Best Practices ≥ 95**; LCP < 2.5 s, CLS < 0.1, INP < 200 ms.
- Preload only the hero image and one font; `font-display: swap`; subset Playfair (Latin); remove unused font weights.
- Audit the ~12 script chunks: dynamic-import below-the-fold client components, keep the rest of the page as server components, avoid shipping animation libraries for decorative effects.
- Add security headers in `next.config` (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`/`frame-ancestors`, HSTS if not set by the host) and long-cache headers for static assets.
- Ensure a branded **404** page (`app/not-found.tsx`, `noindex`) and `app/error.tsx`. Force HTTPS and a single canonical host (www → apex or vice versa) if the host config is in the repo.

## Phase 9: Measurement

- Add privacy-friendly analytics hooks (Plausible/GA4/PostHog. Pick what the repo already uses; if none, create a thin `lib/analytics.ts` with no-op default and env-based provider). Track events: `cta_start_trial_click` (with location), `pricing_toggle`, `plan_cta_click` (plan, cycle), `faq_open`, `share_click` (channel), `how_it_works_click`.
- Add UTM-preserving behaviour on register links.
- Document in the report: connect Google Search Console and Bing Webmaster Tools (domain property), submit `sitemap.xml`, and request indexing of the key pages.

## Phase 10: Verification (do all of these before declaring done)

1. `pnpm lint`, `pnpm typecheck` (or `pnpm exec tsc --noEmit`) and `pnpm build` pass with no new warnings.
2. Run `next start` and `curl` the key pages. Prove with output that: head tags and JSON-LD are present, the header links are in the initial HTML, FAQ answers are in the initial HTML, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/opengraph-image`, `/twitter-image`, `/manifest.webmanifest` return 200 with the right content types, and old `?section=` URLs 301 correctly.
3. Run `pnpm check:seo` and show the passing output.
4. Run Lighthouse (mobile) on `/`, `/pricing`, one feature page and one guide; report the scores. If any target is missed, fix or explain.
5. Check the register flow still receives `plan_id` and `billing_cycle` correctly from every CTA.
6. Take screenshots (desktop 1440 and mobile 390) of the home, pricing and a guide page, plus the generated OG image, and confirm nothing is visually broken.
7. Re-read all new copy for: factual accuracy, no invented claims, Indian-English spelling consistency, no leftover "Visage", "glow", "auth flow", "dreamy" or "login/register" phrases (grep for them).

## Deliverables and final report

Commit in logical phases (conventional commit messages). Finish with a concise report containing:

- What changed (by phase) and the list of new routes and files.
- Verification evidence (command outputs, Lighthouse scores, the OG image path).
- **Owner TODO list**: social URLs, legal entity/address/GSTIN, product screenshots/video, real testimonials/logos, evidence for each statistic, answers needing business facts, competitor-comparison fact checks, confirmation that annual billing and the `trial` param are supported by the backend.
- **Owner decisions**: Starter (3 bookings/month) and Professional (10 bookings/month) caps; INR-only vs international pricing; whether to keep the "Global-ready" claim.
- Manual steps: Search Console and Bing setup, Facebook/LinkedIn/WhatsApp preview validation, directory listings (Capterra, G2, Product Hunt, AlternativeTo) and review collection.

Begin with the discovery step and a short written plan.
