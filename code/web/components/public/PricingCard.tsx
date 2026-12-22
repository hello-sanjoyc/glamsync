import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PLAN, TRIAL_MONTHS, planHref } from "@/lib/pricing";

export function PricingCard({ billingCycle = "monthly" }: { billingCycle?: "monthly" | "yearly" }) {
  const price = billingCycle === "yearly" ? PLAN.yearlyPrice : PLAN.monthlyPrice;
  const period = billingCycle === "yearly" ? "year" : "month";
  return (
    <Card className="relative flex h-full flex-col border-2 border-rosePrimary p-7 shadow-[0_20px_55px_rgba(173,67,107,.13)]">
      <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full rose-gradient px-4 py-1.5 text-xs font-bold text-white">
        First {TRIAL_MONTHS} months free
      </span>
      <span className="text-sm font-semibold text-rosePrimary">{PLAN.name}</span>
      <p className="mt-3 min-h-12 text-sm text-plumMuted">{PLAN.description}</p>
      <div className="mt-6 flex items-end gap-1">
        <strong className="font-editorial text-4xl">₹{price.toLocaleString("en-IN")}</strong>
        <span className="mb-1 text-sm text-plumMuted">/{period}</span>
      </div>
      <Button href={planHref()} variant="primary" className="mt-7 w-full">
        Start free trial
      </Button>
      <div className="my-7 h-px bg-[#eee5e8]" />
      <ul className="space-y-4">
        {PLAN.features.map((feature) => (
          <li className="flex items-start gap-2.5 text-sm" key={feature}>
            <Check size={17} className="mt-0.5 shrink-0 text-rosePrimary" />
            {feature}
          </li>
        ))}
      </ul>
    </Card>
  );
}
