"use client";
import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { DataTable, type Column } from "@/components/dashboard/DataTable";
import { QueryState } from "@/components/dashboard/QueryState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/Card";
import { usePayments } from "@/hooks/usePayments";
import { useInvoicesList } from "@/hooks/useInvoices";
import { useAppointments } from "@/hooks/useAppointments";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { Payment } from "@/types/payment";

// ── Brand colours ──────────────────────────────────────────────────────────
const ROSE        = "#c20d58";
const ROSE_LIGHT  = "#e8527a";
const ROSE_PALE   = "#f4a7bc";
const CHARCOAL    = "#42283f";
const BLUSH       = "#f9e9ed";
const PLUM_MUTED  = "#8a3c64";
const PLUM_SOFT   = "#825b76";
const PLUM_DARK   = "#632274";
const ORCHID      = "#8a4672";
const CREAM       = "#fbf3ed";

// ── Helpers ────────────────────────────────────────────────────────────────
function fmt(minor: number, cur = "INR") {
  return formatCurrency(minor / 100, cur);
}

// ── Stat card ──────────────────────────────────────────────────────────────
function StatCard({
  label, value, valueColor,
}: { label: string; value: string; valueColor?: string }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium text-plumSoft">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${valueColor ?? "text-charcoal"}`}>{value}</p>
    </Card>
  );
}

// ── Table columns ──────────────────────────────────────────────────────────
const columns: Column<Payment>[] = [
  { key: "mrNumber", label: "Transaction ID", render: (row) => <span className="font-mono text-xs text-plumSoft">{row.mrNumber ?? row.referenceNumber ?? "—"}</span> },
  { key: "client", label: "Customer", render: (row) => row.clientName },
  { key: "method", label: "Payment Method", render: (row) => <span className="capitalize">{row.method?.replace("_", " ")}</span> },
  { key: "amount", label: "Amount", render: (row) => <strong>{formatCurrency(row.amountMinor / 100, row.currency)}</strong> },
  { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
  { key: "date", label: "Date", render: (row) => formatDateTime(row.createdAt) },
];

const METHOD_COLORS: Record<string, string> = {
  upi: ROSE,
  bank_transfer: PLUM_DARK,
  card: ORCHID,
  cash: ROSE_LIGHT,
  payment_gateway: ROSE_PALE,
};
const METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  bank_transfer: "Bank",
  card: "Card",
  cash: "Cash",
  payment_gateway: "Gateway",
};

const DATE_RANGES = ["This month", "Last month", "This year", "All time"];

function dateRangeBounds(range: string): { from: Date; to: Date } {
  const now = new Date();
  if (range === "This month") {
    return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  }
  if (range === "Last month") {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from, to };
  }
  if (range === "This year") {
    return { from: new Date(now.getFullYear(), 0, 1), to: now };
  }
  return { from: new Date(0), to: now }; // All time
}

function inRange(dateStr: string, from: Date, to: Date) {
  const d = new Date(dateStr);
  return d >= from && d <= to;
}

// ── Main page ──────────────────────────────────────────────────────────────
export default function PaymentsPage() {
  const query = usePayments();
  const invoicesQuery = useInvoicesList();
  const appointmentsQuery = useAppointments({ limit: 500 });
  const [dateRange, setDateRange] = useState("This month");

  const { from, to } = dateRangeBounds(dateRange);

  const allPayments = query.data ?? [];
  const allInvoices = invoicesQuery.data ?? [];
  const allAppointments = appointmentsQuery.data ?? [];

  // Filter by date range
  const payments = allPayments.filter((p) => inRange(p.createdAt, from, to));
  const invoices = allInvoices.filter((inv) => inRange(inv.createdAt, from, to));
  const appointments = allAppointments.filter((a) => a.status !== "cancelled" && inRange(a.startAt, from, to));
  const cur = allPayments[0]?.currency ?? allInvoices[0]?.currency ?? "INR";

  // ── Summary stats ──────────────────────────────────────────────────────
  const totalRevenueMinor = appointments.reduce((sum, a) => sum + a.totalMinor, 0);
  const totalInvoicedMinor = invoices.reduce((sum, inv) => sum + inv.totalMinor, 0);
  const totalReceivedMinor = payments.filter((p) => p.status === "captured").reduce((sum, p) => sum + p.amountMinor, 0);
  const totalOutstandingMinor = totalRevenueMinor - totalReceivedMinor;
  const refundedMinor = payments.filter((p) => p.status === "refunded").reduce((sum, p) => sum + p.amountMinor, 0);
  const cancelledFromAll = allAppointments.filter((a) => a.status === "cancelled" && inRange(a.startAt, from, to)).reduce((sum, a) => sum + a.totalMinor, 0);

  // ── Invoice vs Payment trend (last 6 months) ───────────────────────────
  const trendData = useMemo(() => {
    const months: { month: string; Invoiced: number; Received: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString("en-IN", { month: "short" });
      const monthInv = invoices
        .filter((inv) => {
          const md = new Date(inv.createdAt);
          return md.getFullYear() === d.getFullYear() && md.getMonth() === d.getMonth();
        })
        .reduce((s, inv) => s + inv.totalMinor, 0);
      const monthRec = payments
        .filter((p) => {
          if (p.status !== "captured") return false;
          const md = new Date(p.createdAt);
          return md.getFullYear() === d.getFullYear() && md.getMonth() === d.getMonth();
        })
        .reduce((s, p) => s + p.amountMinor, 0);
      months.push({ month: label, Invoiced: monthInv / 100, Received: monthRec / 100 });
    }
    return months;
  }, [invoices, payments]);

  // ── Payment methods breakdown ─────────────────────────────────────────
  const methodData = useMemo(() => {
    const map: Record<string, number> = {};
    payments.filter((p) => p.status === "captured").forEach((p) => {
      map[p.method] = (map[p.method] ?? 0) + p.amountMinor;
    });
    return Object.entries(map).map(([method, minor]) => ({
      name: METHOD_LABELS[method] ?? method,
      value: minor / 100,
      color: METHOD_COLORS[method] ?? "#94a3b8",
    }));
  }, [payments]);

  // ── Receivable aging ──────────────────────────────────────────────────
  const agingData = useMemo(() => {
    const now = Date.now();
    const buckets = { current: 0, d30: 0, d60: 0, d60plus: 0 };
    invoices.filter((inv) => inv.balanceMinor > 0).forEach((inv) => {
      const age = Math.floor((now - new Date(inv.createdAt).getTime()) / 86400000);
      if (age <= 0) buckets.current += inv.balanceMinor;
      else if (age <= 30) buckets.d30 += inv.balanceMinor;
      else if (age <= 60) buckets.d60 += inv.balanceMinor;
      else buckets.d60plus += inv.balanceMinor;
    });
    return [
      { label: "Current", value: buckets.current / 100, color: ORCHID },
      { label: "1–30 days", value: buckets.d30 / 100, color: ROSE_LIGHT },
      { label: "31–60 days", value: buckets.d60 / 100, color: ROSE },
      { label: "60+ days", value: buckets.d60plus / 100, color: PLUM_DARK },
    ];
  }, [invoices]);

  const agingMax = Math.max(...agingData.map((d) => d.value), 1);

  // ── Upcoming / overdue ────────────────────────────────────────────────
  const upcomingOverdue = useMemo(() => {
    const now = Date.now();
    return invoices
      .filter((inv) => inv.balanceMinor > 0)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(0, 5)
      .map((inv) => {
        const age = Math.floor((now - new Date(inv.createdAt).getTime()) / 86400000);
        return {
          id: inv.id,
          label: inv.invoiceNumber,
          amount: inv.balanceMinor,
          overdue: age > 30,
        };
      });
  }, [invoices]);

  // ── Recent transactions ───────────────────────────────────────────────
  const recentPayments = [...payments].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10);

  const isLoading = query.isLoading || invoicesQuery.isLoading || appointmentsQuery.isLoading;
  const isError = query.isError || invoicesQuery.isError;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Revenue & transactions"
        title="Payment Dashboard"
        description="Track revenue, invoices, and payment activity."
        action={
          <SearchableSelect
            value={dateRange}
            onChange={setDateRange}
            options={DATE_RANGES.map((r) => ({ value: r, label: r }))}
            className="min-w-36"
          />
        }
      />

      <QueryState loading={isLoading} error={isError} retry={() => { query.refetch(); invoicesQuery.refetch(); }} />

      {!isLoading && !isError && (
        <>
          {/* ── Row 1: 4 primary stats ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Revenue" value={fmt(totalRevenueMinor, cur)} />
            <StatCard label="Total Invoiced" value={fmt(totalInvoicedMinor, cur)} />
            <StatCard label="Total Received" value={fmt(totalReceivedMinor, cur)} valueColor="text-green-600" />
            <StatCard label="Total Outstanding" value={fmt(totalOutstandingMinor, cur)} valueColor="text-amber-600" />
          </div>

          {/* ── Row 2: 4 secondary stats ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Refunded" value={fmt(refundedMinor, cur)} />
            <StatCard label="Cancelled Appointments" value={fmt(cancelledFromAll, cur)} />
            <StatCard label="Pending Payments" value={fmt(payments.filter((p) => p.status === "pending").reduce((s, p) => s + p.amountMinor, 0), cur)} />
            <StatCard label="Total Transactions" value={String(payments.filter((p) => p.status === "captured").length)} />
          </div>

          {/* ── Row 3: Trend chart + Payment methods ── */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-charcoal">Invoice vs Payment Trend</h2>
                <div className="flex gap-4">
                  <span className="flex items-center gap-1.5 text-xs text-plumSoft">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: BLUSH, border: `1px solid ${ROSE_PALE}` }} /> Invoiced
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-plumSoft">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: ROSE }} /> Received
                  </span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trendData} barGap={4} barCategoryGap="30%">
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: PLUM_SOFT }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: PLUM_SOFT }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} width={36} />
                  <Tooltip
                    formatter={(v) => fmt(Number(v) * 100, cur)}
                    contentStyle={{ borderRadius: 8, fontSize: 12, background: CHARCOAL, border: "none", color: "#fff" }}
                    labelStyle={{ color: ROSE_PALE, fontWeight: 600, marginBottom: 4 }}
                    itemStyle={{ color: "#fff" }}
                    cursor={{ fill: "transparent" }}
                  />
                  <Bar dataKey="Invoiced" fill={BLUSH} stroke={ROSE_PALE} strokeWidth={1} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Received" fill={ROSE} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-charcoal">Payment Methods</h2>
              {methodData.length > 0 ? (
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0" style={{ width: 160, height: 160 }}>
                    <ResponsiveContainer width={160} height={160}>
                      <PieChart>
                        <Pie
                          data={methodData}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={76}
                          paddingAngle={2}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                          strokeWidth={0}
                        >
                          {methodData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => fmt(Number(v) * 100, cur)} contentStyle={{ borderRadius: 8, fontSize: 12, border: `1px solid ${BLUSH}` }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xs font-semibold text-charcoal">{methodData.length}</span>
                      <span className="text-[10px] text-plumSoft">methods</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {methodData.map((entry) => (
                      <div key={entry.name} className="flex items-start gap-2">
                        <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: entry.color }} />
                        <div>
                          <p className="text-xs font-medium text-charcoal leading-tight">{entry.name}</p>
                          <p className="text-[10px] text-plumSoft">{fmt(entry.value * 100, cur)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-10 text-center text-xs text-plumSoft">No payment data yet</p>
              )}
            </Card>
          </div>

          {/* ── Row 4: Aging + Upcoming / Overdue ── */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-charcoal">Receivable Aging</h2>
              <div className="space-y-3">
                {agingData.map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-xs text-plumSoft">{row.label}</span>
                    <div className="flex-1 overflow-hidden rounded-full bg-blush" style={{ height: 10 }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.max((row.value / agingMax) * 100, row.value > 0 ? 4 : 0)}%`, background: row.color }}
                      />
                    </div>
                    <span className="w-24 shrink-0 text-right text-xs font-medium text-charcoal">{fmt(row.value * 100, cur)}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-charcoal">Upcoming & Overdue</h2>
              {upcomingOverdue.length > 0 ? (
                <div className="space-y-3">
                  {upcomingOverdue.map((item) => (
                    <div key={item.id} className="flex items-center justify-between">
                      <span className="text-sm text-charcoal">{item.label}</span>
                      <span className={`text-sm font-semibold ${item.overdue ? "text-red-600" : "text-amber-600"}`}>
                        {fmt(item.amount, cur)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-6 text-center text-xs text-plumSoft">No outstanding invoices</p>
              )}
            </Card>
          </div>

          {/* ── Row 5: Recent transactions ── */}
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-charcoal">Recent Payment Transactions</h2>
            <DataTable columns={columns} rows={recentPayments} getKey={(row) => row.id} />
          </Card>
        </>
      )}
    </div>
  );
}
