"use client";
import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { ArrowRight, ArrowUpRight, TrendingUp, ChevronRight, ChevronLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { QueryState } from "@/components/dashboard/QueryState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { useDashboard } from "@/hooks/useDashboard";
import { usePayments } from "@/hooks/usePayments";
import { useInvoicesList } from "@/hooks/useInvoices";
import { useAppointments } from "@/hooks/useAppointments";
import { useClients } from "@/hooks/useClients";
import { useAuthStore } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";

// ── Colours ────────────────────────────────────────────────────────────────
const ROSE      = "#c20d58";
const ROSE_LIGHT = "#f3a8c5";
const PLUM      = "#632274";
const PLUM_SOFT = "#825b76";
const BLUSH     = "#f9e9ed";
const CHARCOAL  = "#42283f";
const SERVICE_COLORS = [ROSE, PLUM, "#c084fc", ROSE_LIGHT, "#fcd34d"];

// ── Date range helpers ─────────────────────────────────────────────────────
const DATE_RANGES = ["This month", "Last month", "This year"];

function dateRangeBounds(range: string) {
  const now = new Date();
  if (range === "Last month") {
    return {
      from: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
    };
  }
  if (range === "This year") {
    return { from: new Date(now.getFullYear(), 0, 1), to: new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999) };
  }
  // This month: full calendar month, not just up to today
  return {
    from: new Date(now.getFullYear(), now.getMonth(), 1),
    to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

function inRange(d: string, from: Date, to: Date) {
  const t = new Date(d);
  return t >= from && t <= to;
}

// ── Stat card ──────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, subColor,
}: { label: string; value: string; sub?: string; subColor?: string }) {
  return (
    <Card className="p-5">
      <p className="text-xs text-plumSoft">{label}</p>
      <p className="mt-1 text-3xl font-bold text-charcoal">{value}</p>
      {sub && <p className={`mt-1 text-xs font-medium ${subColor ?? "text-plumSoft"}`}>{sub}</p>}
    </Card>
  );
}

// ── Mini calendar ──────────────────────────────────────────────────────────
type CalAppt = { id: string; clientName: string; primaryServiceName: string | null; startAt: string; status: string };

function MiniCalendar({ allAppts }: { allAppts: CalAppt[] }) {
  const now = new Date();
  const [offset, setOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year  = new Date(now.getFullYear(), now.getMonth() + offset, 1).getFullYear();
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1).getMonth();
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel  = new Date(year, month, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
  const todayY = now.getFullYear(), todayM = now.getMonth(), todayD = now.getDate();
  const DOW = ["M", "T", "W", "T", "F", "S", "S"];
  const startOffset = (firstDay + 6) % 7;
  const cells: (number | null)[] = Array(startOffset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  // Build a map: dateStr → appointments on that day
  const apptsByDate = useMemo(() => {
    const map = new Map<string, CalAppt[]>();
    allAppts.filter((a) => a.status !== "cancelled").forEach((a) => {
      const key = a.startAt.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    });
    return map;
  }, [allAppts]);

  const selectedAppts = selectedDate ? (apptsByDate.get(selectedDate) ?? []) : [];
  const selectedLabel = selectedDate
    ? new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <>
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-charcoal">{monthLabel}</h3>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setOffset((o) => o - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            {offset !== 0 && (
              <button
                onClick={() => setOffset(0)}
                className="text-[10px] text-plumSoft hover:text-rosePrimary transition-colors px-1"
              >
                Today
              </button>
            )}
            <button
              onClick={() => setOffset((o) => o + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
          {DOW.map((d, i) => (
            <span key={i} className="pb-1 font-semibold text-plumSoft">{d}</span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const hasAppt = apptsByDate.has(dateStr);
            const isToday = d === todayD && month === todayM && year === todayY;
            return (
              <span
                key={i}
                onClick={() => hasAppt && setSelectedDate(dateStr)}
                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs transition-colors
                  ${isToday ? "bg-rosePrimary text-white font-bold" : ""}
                  ${hasAppt && !isToday ? "bg-blush text-rosePrimary font-semibold cursor-pointer hover:bg-rosePrimary hover:text-white" : ""}
                  ${!isToday && !hasAppt ? "text-charcoal" : ""}
                  ${isToday && hasAppt ? "cursor-pointer" : ""}
                `}
              >
                {d}
              </span>
            );
          })}
        </div>
      </Card>

      <Modal open={!!selectedDate} onClose={() => setSelectedDate(null)} title={selectedLabel}>
        <div className="space-y-3">
          {selectedAppts.map((appt) => {
            const t = new Date(appt.startAt);
            const timeLabel = t.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
            const initials = appt.clientName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
            return (
              <div key={appt.id} className="flex items-center gap-3 rounded-xl border border-[#f2e8eb] p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-xs font-bold text-rosePrimary">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-charcoal">{appt.clientName}</p>
                  <p className="text-xs text-plumSoft">{appt.primaryServiceName ?? "Appointment"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-xs text-plumSoft">
                  <CalendarDays size={12} />
                  {timeLabel}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const dashQuery = useDashboard();
  const paymentsQuery = usePayments();
  const invoicesQuery = useInvoicesList();
  const appointmentsQuery = useAppointments({ limit: 500 });
  const clientsQuery = useClients();
  const user = useAuthStore((s) => s.user);
  const name = user?.fullName?.split(" ")[0] ?? "there";
  const [dateRange, setDateRange] = useState("This month");
  const [chartTab, setChartTab] = useState<"Overview" | "Bookings" | "Payments" | "Cash surplus">("Overview");

  const { from, to } = dateRangeBounds(dateRange);

  const allPayments   = paymentsQuery.data ?? [];
  const allInvoices   = invoicesQuery.data ?? [];
  const allAppts      = appointmentsQuery.data ?? [];
  const allClients    = clientsQuery.data ?? [];
  const upcoming      = dashQuery.data?.appointments ?? [];
  const topServices   = dashQuery.data?.topServices ?? [];

  // ── Filtered by date range ─────────────────────────────────────────────
  const payments   = allPayments.filter((p) => inRange(p.createdAt, from, to));
  const invoices   = allInvoices.filter((inv) => inRange(inv.createdAt, from, to));
  const appts      = allAppts.filter((a) => inRange(a.startAt, from, to));

  const cur = allPayments[0]?.currency ?? "INR";

  // ── Stats ──────────────────────────────────────────────────────────────
  const totalBookingValue    = appts.filter((a) => a.status !== "cancelled").reduce((s, a) => s + a.totalMinor, 0);
  const paymentsReceived     = payments.filter((p) => p.status === "captured").reduce((s, p) => s + p.amountMinor, 0);
  const outstandingBalance   = invoices.reduce((s, inv) => s + (inv.balanceMinor > 0 ? inv.balanceMinor : 0), 0);
  const confirmedBookings    = appts.filter((a) => a.status === "confirmed" || a.status === "completed").length;
  const upcomingCount        = allAppts.filter((a) => new Date(a.startAt) > new Date() && a.status !== "cancelled").length;
  const pendingPaymentCount  = invoices.filter((inv) => inv.balanceMinor > 0).length;
  const totalClients         = allClients.length;

  // ── Business performance trend (last 6 months) ─────────────────────────
  const trendData = useMemo(() => {
    const months: { month: string; "Booking value": number; Payments: number; Expenses: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString("en-IN", { month: "short" });
      const bv = allAppts
        .filter((a) => {
          if (a.status === "cancelled") return false;
          const md = new Date(a.startAt);
          return md.getFullYear() === d.getFullYear() && md.getMonth() === d.getMonth();
        })
        .reduce((s, a) => s + a.totalMinor / 100, 0);
      const rec = allPayments
        .filter((p) => {
          if (p.status !== "captured") return false;
          const md = new Date(p.createdAt);
          return md.getFullYear() === d.getFullYear() && md.getMonth() === d.getMonth();
        })
        .reduce((s, p) => s + p.amountMinor / 100, 0);
      // Expenses not yet tracked — placeholder at 0
      months.push({ month: label, "Booking value": bv, Payments: rec, Expenses: 0 });
    }
    return months;
  }, [allAppts, allPayments]);

  // ── Revenue by service (uses all appointments, not date-filtered) ─────────
  const serviceData = useMemo(() => {
    const map: Record<string, number> = {};
    allAppts.filter((a) => a.status !== "cancelled" && a.primaryServiceName).forEach((a) => {
      const svc = a.primaryServiceName!;
      map[svc] = (map[svc] ?? 0) + a.totalMinor / 100;
    });
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const top4 = entries.slice(0, 4);
    const other = entries.slice(4).reduce((s, [, v]) => s + v, 0);
    if (other > 0) top4.push(["Other", other]);
    return top4.map(([name, value], i) => ({ name, value, color: SERVICE_COLORS[i] ?? "#94a3b8" }));
  }, [appts]);

  const totalServiceValue = serviceData.reduce((s, d) => s + d.value, 0);


  // ── Enquiry conversion (pending → confirmed → completed) ───────────────
  const enquiryTotal   = allAppts.length;
  const confirmed      = allAppts.filter((a) => ["confirmed", "completed"].includes(a.status)).length;
  const completed      = allAppts.filter((a) => a.status === "completed").length;

  // ── Requires attention ─────────────────────────────────────────────────
  const overdueInvoices    = allInvoices.filter((inv) => {
    if (inv.balanceMinor <= 0) return false;
    const age = (Date.now() - new Date(inv.createdAt).getTime()) / 86400000;
    return age > 30;
  }).length;
  const pendingAppts = allAppts.filter((a) => a.status === "pending").length;

  const isLoading = dashQuery.isLoading || paymentsQuery.isLoading || appointmentsQuery.isLoading;
  const isError   = dashQuery.isError || paymentsQuery.isError;

  return (
    <>
      <PageHeader
        eyebrow="Your business at a glance"
        title={`Welcome back, ${name} ✨`}
        description="Here's what's happening in your studio today."
        action={
          <SearchableSelect
            value={dateRange}
            onChange={setDateRange}
            options={DATE_RANGES.map((r) => ({ value: r, label: r }))}
            className="min-w-36"
          />
        }
      />

      <QueryState loading={isLoading} error={isError} retry={() => { dashQuery.refetch(); paymentsQuery.refetch(); }} />

      {!isLoading && !isError && (
        <>
          {/* ── Row 1: Primary stats ── */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Booking Value"
              value={formatCurrency(totalBookingValue / 100, cur)}
              sub={`${appts.filter((a) => a.status !== "cancelled").length} appointments`}
              subColor="text-green-600"
            />
            <StatCard
              label="Payments Received"
              value={formatCurrency(paymentsReceived / 100, cur)}
              sub={`${payments.filter((p) => p.status === "captured").length} transactions`}
              subColor="text-green-600"
            />
            <StatCard
              label="Outstanding Balance"
              value={formatCurrency(outstandingBalance / 100, cur)}
              sub={pendingPaymentCount > 0 ? `${pendingPaymentCount} invoices pending` : "All settled"}
              subColor={pendingPaymentCount > 0 ? "text-amber-600" : "text-green-600"}
            />
            <StatCard
              label="Confirmed Bookings"
              value={String(confirmedBookings)}
              sub={`${upcomingCount} upcoming`}
              subColor="text-green-600"
            />
          </div>

          {/* ── Row 2: Secondary stats ── */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Upcoming Appointments"
              value={String(upcomingCount)}
              sub={`${allAppts.filter((a) => { const d = new Date(a.startAt); const now = new Date(); const in7 = new Date(); in7.setDate(in7.getDate() + 7); return d >= now && d <= in7 && a.status !== "cancelled"; }).length} in next 7 days`}
            />
            <StatCard
              label="Pending Confirmations"
              value={String(pendingAppts)}
              sub={pendingAppts > 0 ? "Awaiting action" : "All confirmed"}
              subColor={pendingAppts > 0 ? "text-amber-600" : "text-green-600"}
            />
            <StatCard
              label="Total Clients"
              value={totalClients.toLocaleString("en-IN")}
              sub={`${allClients.filter((c) => inRange(c.createdAt ?? "", from, to)).length} new this period`}
              subColor="text-green-600"
            />
            <StatCard
              label="Net Received"
              value={formatCurrency((paymentsReceived - allPayments.filter((p) => p.status === "refunded").reduce((s, p) => s + p.amountMinor, 0)) / 100, cur)}
              sub={`After ${formatCurrency(allPayments.filter((p) => p.status === "refunded").reduce((s, p) => s + p.amountMinor, 0) / 100, cur)} refunds`}
            />
          </div>

          {/* ── Row 3: Business Performance chart + Revenue by Service ── */}
          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-charcoal">Business Performance</h2>
              <p className="mb-3 text-xs text-plumSoft">Last six months</p>

              {/* Tabs */}
              <div className="mb-4 flex gap-1">
                {(["Overview", "Bookings", "Payments", "Cash surplus"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setChartTab(tab)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      chartTab === tab
                        ? "bg-charcoal text-white"
                        : "text-plumSoft hover:text-charcoal"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={trendData} barGap={4} barCategoryGap="28%">
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: PLUM_SOFT }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 10, fill: PLUM_SOFT }} axisLine={false} tickLine={false} width={40}
                    tickFormatter={(v) => v >= 100000 ? `₹${(v / 100000).toFixed(0)}L` : v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`}
                  />
                  <Tooltip
                    formatter={(v, name) => [formatCurrency(Number(v), cur), name]}
                    contentStyle={{ borderRadius: 8, fontSize: 12, border: `1px solid ${BLUSH}` }}
                  />
                  {/* Overview or Bookings: show Booking value */}
                  {(chartTab === "Overview" || chartTab === "Bookings") && (
                    <Bar dataKey="Booking value" fill={ROSE} radius={[4, 4, 0, 0]} />
                  )}
                  {/* Overview or Payments: show Payments */}
                  {(chartTab === "Overview" || chartTab === "Payments") && (
                    <Bar dataKey="Payments" fill="#c084fc" radius={[4, 4, 0, 0]} />
                  )}
                  {/* Overview or Cash surplus: show Expenses */}
                  {(chartTab === "Overview" || chartTab === "Cash surplus") && (
                    <Bar dataKey="Expenses" fill="#d4a574" radius={[4, 4, 0, 0]} />
                  )}
                </BarChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div className="mt-3 flex justify-center gap-5">
                {(chartTab === "Overview" || chartTab === "Bookings") && (
                  <span className="flex items-center gap-1.5 text-xs text-plumSoft">
                    <span className="h-2 w-2 rounded-full" style={{ background: ROSE }} /> Booking value
                  </span>
                )}
                {(chartTab === "Overview" || chartTab === "Payments") && (
                  <span className="flex items-center gap-1.5 text-xs text-plumSoft">
                    <span className="h-2 w-2 rounded-full bg-purple-400" /> Payments
                  </span>
                )}
                {(chartTab === "Overview" || chartTab === "Cash surplus") && (
                  <span className="flex items-center gap-1.5 text-xs text-plumSoft">
                    <span className="h-2 w-2 rounded-full" style={{ background: "#d4a574" }} /> Expenses
                  </span>
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-charcoal">Revenue by Service</h2>
              {serviceData.length > 0 ? (
                <div className="flex items-center gap-4">
                  {/* Donut */}
                  <div className="relative shrink-0" style={{ width: 200, height: 200 }}>
                    <ResponsiveContainer width={200} height={200}>
                      <PieChart>
                        <Pie
                          data={serviceData}
                          cx="50%"
                          cy="50%"
                          innerRadius={68}
                          outerRadius={96}
                          paddingAngle={2}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                          strokeWidth={0}
                        >
                          {serviceData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(v) => formatCurrency(Number(v), cur)}
                          contentStyle={{ borderRadius: 8, fontSize: 12, border: `1px solid ${BLUSH}` }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Centre label */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-charcoal">
                        {totalServiceValue >= 100000
                          ? `₹${(totalServiceValue / 100000).toFixed(2)}L`
                          : formatCurrency(totalServiceValue, cur)}
                      </span>
                      <span className="text-xs text-plumSoft">Booking value</span>
                    </div>
                  </div>

                  {/* Legend — name + amount on two lines */}
                  <div className="flex flex-col gap-3">
                    {serviceData.map((entry) => (
                      <div key={entry.name} className="flex items-start gap-2">
                        <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full" style={{ background: entry.color }} />
                        <div>
                          <p className="text-sm font-medium text-charcoal leading-tight">{entry.name}</p>
                          <p className="text-xs text-plumSoft">{formatCurrency(entry.value, cur)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-16 text-center text-xs text-plumSoft">No service data yet</p>
              )}
            </Card>
          </div>

          {/* ── Row 4: Upcoming Appointments + Mini Calendar ── */}
          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-charcoal">Upcoming Appointments</h2>
                <Link href="/appointments" className="flex items-center gap-1 text-xs font-semibold text-rosePrimary hover:underline">
                  View all <ArrowRight size={13} />
                </Link>
              </div>
              <div className="space-y-3">
                {upcoming.length === 0 && (
                  <p className="py-4 text-center text-xs text-plumSoft">No upcoming appointments</p>
                )}
                {upcoming.map((appt) => {
                  const d = new Date(appt.startAt);
                  const dateLabel = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
                  const timeLabel = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
                  const initials = appt.clientName.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
                  return (
                    <div key={appt.id} className="flex items-center gap-4 border-b border-[#f2e8eb] py-3 last:border-0">
                      {/* Avatar + name + number */}
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-xs font-bold text-rosePrimary">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/clients/${appt.clientId}`} className="truncate block text-sm font-semibold text-charcoal hover:text-rosePrimary transition-colors">
                            {appt.clientName}
                          </Link>
                          <Link href={`/appointments/${appt.id}`} className="truncate block text-xs text-plumSoft hover:text-rosePrimary transition-colors">
                            {appt.appointmentNumber}
                          </Link>
                        </div>
                      </div>
                      {/* Service name */}
                      <div className="hidden min-w-0 flex-1 sm:block">
                        <p className="truncate text-sm text-plumSoft">{appt.primaryServiceName ?? "—"}</p>
                        {appt.location && (
                          <p className="truncate text-xs text-plumSoft opacity-60">{appt.location}</p>
                        )}
                      </div>
                      {/* Date + time */}
                      <div className="shrink-0 text-right">
                        <p className="text-sm text-charcoal">{dateLabel}</p>
                        <p className="text-xs text-plumSoft">{timeLabel}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <MiniCalendar allAppts={allAppts} />
          </div>

          {/* ── Row 5: Enquiry Conversion + Requires Attention ── */}
          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-charcoal">Booking Funnel</h2>
              <div className="space-y-4">
                {[
                  { label: "Total Bookings", value: enquiryTotal, pct: 100, color: ROSE_LIGHT },
                  { label: "Confirmed", value: confirmed, pct: enquiryTotal ? Math.round(confirmed / enquiryTotal * 100) : 0, color: PLUM },
                  { label: "Completed", value: completed, pct: enquiryTotal ? Math.round(completed / enquiryTotal * 100) : 0, color: ROSE },
                ].map(({ label, value, pct, color }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-xs text-plumSoft">{label}</span>
                    <div className="flex-1 overflow-hidden rounded-full bg-blush" style={{ height: 10 }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, transition: "width 0.4s" }} />
                    </div>
                    <span className="w-8 shrink-0 text-right text-xs font-semibold text-charcoal">{value}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-charcoal">Requires Your Attention</h2>
              <div className="space-y-3">
                {[
                  { dot: ROSE, text: `${pendingAppts} booking${pendingAppts !== 1 ? "s" : ""} awaiting confirmation`, href: "/appointments" },
                  { dot: "#f59e0b", text: `${overdueInvoices} overdue invoice${overdueInvoices !== 1 ? "s" : ""} (30+ days)`, href: "/payments" },
                  { dot: "#ca8a04", text: `${allInvoices.filter((inv) => inv.balanceMinor > 0).length} invoice${allInvoices.filter((inv) => inv.balanceMinor > 0).length !== 1 ? "s" : ""} with outstanding balance`, href: "/payments" },
                ].map(({ dot, text, href }) => (
                  <Link key={text} href={href} className="flex items-center gap-3 rounded-lg p-2 hover:bg-blush transition-colors">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dot }} />
                    <span className="flex-1 text-sm text-charcoal">{text}</span>
                    <ChevronRight size={14} className="text-plumSoft" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
