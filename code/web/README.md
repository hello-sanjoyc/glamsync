# GlamSync frontend

Next.js App Router frontend for GlamSync. It includes a public marketing and content site, a sample dashboard, mock authentication, and typed mock services. The public pages are server rendered. The dashboard is a frontend demonstration and does not connect to a production booking or payment service.

## Start

```bash
cd code/web
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Any valid email and a password of at least six characters work in demo sign in. The token and display name are stored locally; they do not authenticate against a server.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm start
# In another terminal:
pnpm check:seo
```

Set `SEO_BASE_URL=http://localhost:3218` when checking a server on a different port. `check:seo` verifies key page metadata, social images, JSON-LD, H1s, FAQ HTML, internal links, sitemap, metadata routes and legacy redirects. It fails with a non-zero exit code.

## Configuration

- `NEXT_PUBLIC_SITE_URL`: canonical host; defaults to `https://glamsync.app`.
- `NEXT_PUBLIC_API_BASE_URL`: Axios API base URL for future backend integration.
- `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`: optional cookie-free Plausible domain. Without it, analytics hooks do nothing.

`lib/site.ts` holds public site identity and owner-controlled profile fields. `lib/pricing.ts` holds published INR plan values. `content/faq.ts`, `content/features.ts`, `content/guides.ts`, `content/comparisons.ts` and `content/proof.ts` drive visible copy and structured data. Unverified statistics, testimonials and logos are deliberately hidden.

The site provides `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `llms.txt`, JSON-LD and generated per-page Open Graph cards. The default social card is also saved as `public/og-default.png`. `scripts/generate-og.mjs` can refresh it from a running local server. The favicon and touch icons are static files in `app/`. The bundled Playfair Display and Inter fonts are covered by the licence files in `assets/fonts/`.

## Owner review before launch

- Confirm the legal entity, address, GSTIN and official social profiles in `lib/site.ts`.
- Replace the placeholder privacy and terms pages with reviewed policies; they are currently `noindex`.
- Supply approved product WebP screenshots for the booking calendar, client profile, invoice and portfolio, plus a product video, poster and captions. `ProductShot` currently falls back to an interface illustration.
- Provide evidence, dates and permission for each statistic, testimonial and customer logo in `content/proof.ts` before setting `verified: true`.
- Confirm payment methods, production security controls, data retention, end-of-trial terms, plan changes and support hours before adding those claims to FAQ schema.
- Confirm that the live registration flow accepts `plan_id` and `billing_cycle`. This demo preserves those URL parameters but does not use them. The `trial` parameter is omitted. Annual billing is shown as an advertised saving, with checkout disabled until confirmed.
- Recheck official competitor pricing sources and regional availability before publishing comparisons. Each page is dated November 2026.
- Decide whether Starter's 3 bookings/month and Professional's 10 bookings/month suit the intended positioning. Confirm INR-only versus international billing. The unverified “Global-ready” claim is omitted.

## Search and share setup

Connect a domain property in Google Search Console and Bing Webmaster Tools, submit `https://glamsync.app/sitemap.xml`, and request indexing for the key pages. After deployment, check a few URLs in Facebook Sharing Debugger, LinkedIn Post Inspector, a WhatsApp preview, Google Rich Results Test and Schema.org Validator. Directory listings and review collection should use verified business details and real customer consent.
