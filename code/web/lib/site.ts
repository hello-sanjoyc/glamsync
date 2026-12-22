/** Public, owner-confirmed site facts. Keep uncertain fields empty. */
export const SITE = {
  name: "GlamSync",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://glamsync.app").replace(/\/$/, ""),
  tagline: "Run the artistry, we'll run the business.",
  title: "GlamSync: Booking Software for Makeup Artists",
  description: "Booking, client CRM, invoicing and portfolio tools for solo makeup artists in India. Try the Professional plan free for 2 months, then ₹499/month.",
  email: "hello@glamsync.app",
  locale: "en_IN",
  language: "en-IN",
  themeColor: "#632274",
  backgroundColor: "#fbf3ed",
  // TODO(owner): Add only official, active social profiles.
  social: { instagram: "", linkedin: "", youtube: "", x: "", facebook: "" },
  // TODO(owner): Confirm legal entity, address and GSTIN before publication.
  company: { legalName: "", address: "", gstin: "" },
} as const;

export const absoluteUrl = (path: string) => new URL(path, `${SITE.url}/`).toString();
