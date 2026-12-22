"use client";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ReviewsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Client love"
        title="Reviews"
        description="Celebrate feedback and respond to every client."
      />
      <Card className="p-8">
        <EmptyState
          title="Reviews are coming soon"
          description="Collecting and replying to client reviews is on the way. Check back soon."
        />
      </Card>
    </>
  );
}
