"use client";
import { Gift, Mail, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export default function MarketingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Keep the conversation going"
        title="Marketing"
        description="Reach clients with timely, thoughtful messages."
      />
      <div className="mb-7 grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <span className="rounded-xl bg-[#e8f6ec] p-3 text-[#43895b] inline-flex">
            <MessageCircle size={20} />
          </span>
          <h3 className="mt-4 font-semibold">WhatsApp Campaigns</h3>
          <p className="mt-2 text-sm leading-6 text-plumMuted">
            Send personal offers and updates right where your clients chat.
          </p>
        </Card>
        <Card className="p-5">
          <span className="rounded-xl bg-[#f8e5ed] p-3 text-rosePrimary inline-flex">
            <Mail size={20} />
          </span>
          <h3 className="mt-4 font-semibold">Email Campaigns</h3>
          <p className="mt-2 text-sm leading-6 text-plumMuted">
            Build lasting connections with beautiful email updates.
          </p>
        </Card>
        <Card className="p-5">
          <span className="rounded-xl bg-[#fff0d8] p-3 text-[#ae7b29] inline-flex">
            <Gift size={20} />
          </span>
          <h3 className="mt-4 font-semibold">Promo Coupons</h3>
          <p className="mt-2 text-sm leading-6 text-plumMuted">
            Create offers that bring clients back to the chair.
          </p>
        </Card>
      </div>
      <Card className="p-8">
        <EmptyState
          title="Marketing campaigns are coming soon"
          description="Campaign sending, coupons, and automation tools are on the way. Check back soon."
        />
      </Card>
    </>
  );
}
