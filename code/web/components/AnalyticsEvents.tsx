"use client";
import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

export function AnalyticsEvents() {
  useEffect(() => {
    function click(event: MouseEvent) {
      const anchor = (event.target as Element)?.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (href.includes("#how-it-works")) trackEvent("how_it_works_click", { location: window.location.pathname });
      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname !== "/register") return;
      trackEvent("cta_start_trial_click", { location: window.location.pathname });
      const plan = destination.searchParams.get("plan_id");
      if (plan) trackEvent("plan_cta_click", { plan, cycle: destination.searchParams.get("billing_cycle") || "monthly" });
      let changed = false;
      for (const [key, value] of new URLSearchParams(window.location.search)) if (key.startsWith("utm_") && !destination.searchParams.has(key)) { destination.searchParams.set(key, value); changed = true; }
      if (changed) { event.preventDefault(); window.location.assign(destination.toString()); }
    }
    function toggle(event: Event) { const element = event.target; if (element instanceof HTMLDetailsElement && element.open) trackEvent("faq_open", { question: element.querySelector("summary")?.textContent?.trim() || "unknown" }); }
    document.addEventListener("click", click, true);
    document.addEventListener("toggle", toggle, true);
    return () => { document.removeEventListener("click", click, true); document.removeEventListener("toggle", toggle, true); };
  }, []);
  return null;
}
