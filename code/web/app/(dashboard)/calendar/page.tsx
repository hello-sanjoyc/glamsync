"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { CreateAppointmentModal } from "@/components/dashboard/CreateAppointmentModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { useAppointments } from "@/hooks/useAppointments";
import type { Appointment } from "@/types/appointment";

// ─── helpers ────────────────────────────────────────────────────────────────

const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTH_FULL  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAY_SHORT   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

// Local calendar date as YYYY-MM-DD (no UTC conversion)
function localIsoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Monday of the week containing d, shifted by weekOffset weeks */
function mondayOf(d: Date, weekOffset = 0) {
  const m = startOfDay(d);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7) + weekOffset * 7);
  return m;
}

function dateRange(view: string, offset: number, today: Date): { from: Date; to: Date } {
  if (view === "Month") {
    const from = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const to   = new Date(today.getFullYear(), today.getMonth() + offset + 1, 0);
    return { from, to };
  }
  if (view === "Day") {
    const from = startOfDay(today);
    from.setDate(from.getDate() + offset);
    return { from, to: from };
  }
  // Week
  const from = mondayOf(today, offset);
  const to   = new Date(from);
  to.setDate(from.getDate() + 6);
  return { from, to };
}

function rangeLabel(view: string, offset: number, today: Date): string {
  const { from, to } = dateRange(view, offset, today);
  if (view === "Month") return `${MONTH_FULL[from.getMonth()]} ${from.getFullYear()}`;
  if (view === "Day")   return `${from.getDate()} ${MONTH_SHORT[from.getMonth()]} ${from.getFullYear()}`;
  // Week
  if (from.getMonth() === to.getMonth())
    return `${from.getDate()}–${to.getDate()} ${MONTH_SHORT[to.getMonth()]} ${to.getFullYear()}`;
  if (from.getFullYear() === to.getFullYear())
    return `${from.getDate()} ${MONTH_SHORT[from.getMonth()]} – ${to.getDate()} ${MONTH_SHORT[to.getMonth()]} ${to.getFullYear()}`;
  return `${from.getDate()} ${MONTH_SHORT[from.getMonth()]} ${from.getFullYear()} – ${to.getDate()} ${MONTH_SHORT[to.getMonth()]} ${to.getFullYear()}`;
}

const TONES = [
  "bg-[#f9e3eb] text-[#903c60]",
  "bg-[#fff0d5] text-[#926a28]",
  "bg-[#e9f4e8] text-[#48724e]",
  "bg-[#e8edf9] text-[#3c5490]",
  "bg-[#f3e9f9] text-[#7c3c90]",
];

function toneFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// ─── component ──────────────────────────────────────────────────────────────

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 – 21:00
const CELL_H = 64; // px per hour slot

export default function CalendarPage() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [view, setView]     = useState("Month");
  const [createOpen, setCreateOpen] = useState(false);
  const [offset, setOffset] = useState(0);

  const { from, to } = useMemo(() => dateRange(view, offset, today), [view, offset, today]);
  const label         = useMemo(() => rangeLabel(view, offset, today), [view, offset, today]);

  const query = useAppointments({
    dateFrom: new Date(from.getFullYear(), from.getMonth(), from.getDate(), 0, 0, 0).toISOString(),
    dateTo:   new Date(to.getFullYear(),   to.getMonth(),   to.getDate(),   23, 59, 59).toISOString(),
  });

  const appointments: Appointment[] = query.data ?? [];

  function changeView(v: string) { setView(v); setOffset(0); }

  // Build a date → Appointment[] map for fast lookup
  const byDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const appt of appointments) {
      const key = localIsoDate(new Date(appt.startAt));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(appt);
    }
    return map;
  }, [appointments]);

  // ── Month view ────────────────────────────────────────────────────────────
  function MonthView() {
    const startDow = (from.getDay() + 6) % 7; // 0=Mon
    const lastDay  = to.getDate();
    const totalCells = Math.ceil((startDow + lastDay) / 7) * 7;
    const isThisMonth = from.getFullYear() === today.getFullYear() && from.getMonth() === today.getMonth();

    return (
      <div className="grid grid-cols-7 gap-1">
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => (
          <div key={d} className="p-2 text-center text-xs font-semibold text-plumSoft">{d}</div>
        ))}
        {Array.from({ length: totalCells }, (_, i) => {
          const dayNum = i - startDow + 1;
          const inMonth = dayNum >= 1 && dayNum <= lastDay;
          const isToday = inMonth && isThisMonth && dayNum === today.getDate();
          const cellDate = inMonth ? localIsoDate(new Date(from.getFullYear(), from.getMonth(), dayNum)) : null;
          const dayAppts = cellDate ? (byDate.get(cellDate) ?? []) : [];

          return (
            <div
              key={i}
              className={`min-h-24 rounded-lg border p-2 text-xs ${
                isToday    ? "border-rosePrimary bg-[#fff5f8]"
                : inMonth  ? "border-[#f3eaed]"
                :             "border-[#f9f4f6] bg-[#fdfafb]"
              }`}
            >
              <span className={
                isToday   ? "flex h-5 w-5 items-center justify-center rounded-full bg-rosePrimary text-[11px] font-bold text-white"
                : inMonth ? "text-charcoal"
                :            "text-plumSoft/40"
              }>
                {inMonth ? dayNum : ""}
              </span>
              <div className="mt-1 space-y-0.5 overflow-hidden">
                {dayAppts.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/appointments/${a.id}`} className={`block truncate rounded px-1 py-0.5 text-[10px] font-medium ${toneFor(a.id)}`}>
                    {new Date(a.startAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}
                    {" "}
                    {a.clientName}{a.primaryServiceName ? ` · ${a.primaryServiceName}` : ""}
                  </Link>
                ))}
                {dayAppts.length > 3 && (
                  <div className="text-[10px] text-plumSoft">+{dayAppts.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ── Week / Day view ───────────────────────────────────────────────────────
  function TimelineView() {
    const cols: Date[] = view === "Day"
      ? [from]
      : Array.from({ length: 7 }, (_, i) => { const d = new Date(from); d.setDate(from.getDate() + i); return d; });

    return (
      <div className="table-wrap">
        <div
          className="grid min-w-[600px]"
          style={{ gridTemplateColumns: `64px repeat(${cols.length}, 1fr)` }}
        >
          {/* Header */}
          <div className="border-b border-[#f1e8eb]" />
          {cols.map((colDate) => {
            const isToday = sameDay(colDate, today);
            const name    = DAY_SHORT[colDate.getDay()];
            const num     = colDate.getDate();
            return (
              <div
                key={localIsoDate(colDate)}
                className={`border-b border-l border-[#f1e8eb] py-3 text-center text-xs font-semibold ${
                  isToday ? "bg-[#fff5f8] text-rosePrimary" : "text-charcoal"
                }`}
              >
                {isToday ? (
                  <span className="inline-flex flex-col items-center gap-0.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rosePrimary text-[11px] font-bold text-white">{num}</span>
                    <span className="text-rosePrimary">{name}</span>
                  </span>
                ) : `${name} ${num}`}
              </div>
            );
          })}

          {/* Hour rows */}
          {HOURS.map((hour) => (
            <div key={hour} className="contents">
              <div
                className="border-b border-[#f4ecee] pr-2 pt-1 text-right text-[11px] text-plumSoft"
                style={{ height: CELL_H }}
              >
                {String(hour).padStart(2, "0")}:00
              </div>
              {cols.map((colDate) => {
                const key    = localIsoDate(colDate);
                const isToday = sameDay(colDate, today);
                const appts  = (byDate.get(key) ?? []).filter((a) => {
                  const h = new Date(a.startAt).getHours();
                  return h === hour;
                });
                return (
                  <div
                    key={key + hour}
                    className={`relative border-b border-l border-[#f4ecee] p-0.5 ${isToday ? "bg-[#fffcfd]" : ""}`}
                    style={{ height: CELL_H }}
                  >
                    {appts.map((a) => {
                      const start  = new Date(a.startAt);
                      const end    = new Date(a.endAt);
                      const topPct = (start.getMinutes() / 60) * 100;
                      const durMin = Math.max(30, (end.getTime() - start.getTime()) / 60000);
                      const heightPx = (durMin / 60) * CELL_H - 4;
                      return (
                        <Link
                          key={a.id}
                          href={`/appointments/${a.id}`}
                          className={`absolute inset-x-0.5 z-10 overflow-hidden rounded-lg px-2 py-1 text-[11px] font-semibold shadow-sm ${toneFor(a.id)}`}
                          style={{ top: `${topPct}%`, height: heightPx }}
                        >
                          <div className="truncate">{a.clientName}</div>
                          {a.primaryServiceName && (
                            <div className="truncate font-normal opacity-80">{a.primaryServiceName}</div>
                          )}
                          <div className="font-normal opacity-70">
                            {start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}
                            {" – "}
                            {end.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Plan with ease"
        title="Calendar"
        description="Your studio schedule, beautifully organized."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={16} />
            Add Booking
          </Button>
        }
      />

      <Card className="min-w-0 overflow-hidden p-5">
        {/* Toolbar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              aria-label="Previous period"
              onClick={() => setOffset((v) => v - 1)}
              className="rounded-lg border border-[#eee4e6] p-2 hover:bg-[#f5edf0] transition-colors"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              aria-label="Next period"
              onClick={() => setOffset((v) => v + 1)}
              className="rounded-lg border border-[#eee4e6] p-2 hover:bg-[#f5edf0] transition-colors"
            >
              <ChevronRight size={15} />
            </button>
            <strong className="ml-2 text-sm text-charcoal">{label}</strong>
            {offset !== 0 && (
              <button
                onClick={() => setOffset(0)}
                className="ml-1 rounded-lg border border-[#eee4e6] px-3 py-1.5 text-xs text-plumSoft hover:bg-[#f5edf0] transition-colors"
              >
                Today
              </button>
            )}
            {query.isLoading && (
              <span className="ml-2 text-xs text-plumSoft animate-pulse">Loading…</span>
            )}
          </div>
          <Tabs items={["Month", "Week", "Day"]} active={view} onChange={changeView} />
        </div>

        {query.isError && (
          <p className="py-6 text-center text-sm text-red-500">Failed to load appointments.</p>
        )}

        {!query.isError && view === "Month" && <MonthView />}
        {!query.isError && (view === "Week" || view === "Day") && <TimelineView />}
      </Card>

      <CreateAppointmentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => query.refetch()}
      />
    </>
  );
}
