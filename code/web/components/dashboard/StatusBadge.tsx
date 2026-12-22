import { Badge } from "@/components/ui/Badge";

const formatStatus = (s: string) =>
  s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "confirmed" || status === "active"
      ? "rose"
      : status === "paid" || status === "completed"
        ? "green"
        : status === "pending" || status === "draft"
          ? "amber"
          : status === "cancelled" || status === "failed"
            ? "red"
            : "gray";
  return <Badge tone={tone}>{formatStatus(status)}</Badge>;
}
