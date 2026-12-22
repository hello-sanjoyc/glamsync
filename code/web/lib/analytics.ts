type EventName = "cta_start_trial_click" | "pricing_toggle" | "plan_cta_click" | "faq_open" | "share_click" | "how_it_works_click";
type EventProperties = Record<string, string | number | boolean>;

/** No-op until an owner configures an analytics provider. */
export function trackEvent(name: EventName, properties: EventProperties = {}) {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN) return;
  const plausible = (window as Window & { plausible?: (event: string, options?: { props: EventProperties }) => void }).plausible;
  plausible?.(name, { props: properties });
}
