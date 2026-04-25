"use client";

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

export default function MonthCalendar({
    monthDate,
    onPrevMonth,
    onNextMonth,
    appointments = [],
    onDateClick,
}) {
    const monthLabel = (dateObj) =>
        dateObj
            .toLocaleDateString(undefined, { month: "long", year: "numeric" })
            .toUpperCase();

    const buildCalendarGrid = (dateObj) => {
        const year = dateObj.getFullYear();
        const month = dateObj.getMonth();
        const firstOfMonth = new Date(year, month, 1);
        const startDay = firstOfMonth.getDay(); // 0=Sun
        const gridStart = new Date(year, month, 1 - startDay);

        const days = [];
        for (let i = 0; i < 42; i++) {
            const d = new Date(gridStart);
            d.setDate(gridStart.getDate() + i);
            days.push(d);
        }
        return days;
    };

    const hasApptOn = (dateObj) => {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, "0");
        const d = String(dateObj.getDate()).padStart(2, "0");
        const key = `${y}-${m}-${d}`;
        return appointments.some((a) => {
            const dt = a?.start_at || a?.date || a?.scheduled_at || a?.start_time || a?.created_at;
            if (!dt) return false;
            const ap = new Date(dt);
            if (isNaN(ap)) return false;
            const ay = ap.getFullYear();
            const am = String(ap.getMonth() + 1).padStart(2, "0");
            const ad = String(ap.getDate()).padStart(2, "0");
            return `${ay}-${am}-${ad}` === key;
        });
    };

    return (
        <div className="bg-white rounded-xl p-5 border border-purple-200">
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-800 flex items-center">
                    <CalendarIcon className="w-4 h-4 mr-2" /> {monthLabel(monthDate)}
                </h3>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onPrevMonth}
                        className="p-1 rounded hover:bg-gray-100 text-gray-600"
                        aria-label="Previous month"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onNextMonth}
                        className="p-1 rounded hover:bg-gray-100 text-gray-600"
                        aria-label="Next month"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 text-[11px] text-gray-500 mb-2">
                {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((w) => (
                    <div key={w} className="text-center">
                        {w}
                    </div>
                ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-y-2">
                {buildCalendarGrid(monthDate).map((d, idx) => {
                    const inMonth = d.getMonth() === monthDate.getMonth();
                    const isAppt = hasApptOn(d);
                    const t = new Date();
                    const isToday =
                        d.getFullYear() === t.getFullYear() &&
                        d.getMonth() === t.getMonth() &&
                        d.getDate() === t.getDate();

                    const base = "w-8 h-8 mx-auto flex items-center justify-center rounded-full ";
                    let cls = base;
                    if (!inMonth) {
                        cls += "text-gray-300";
                    } else if (isAppt) {
                        cls += "bg-purple-800 text-white";
                    } else if (isToday) {
                        cls += "ring-1 ring-purple-400 text-gray-900";
                    } else {
                        cls += "text-gray-700";
                    }

                    const handleClick = () => {
                        if (!onDateClick) return;
                        const y = d.getFullYear();
                        const m = String(d.getMonth() + 1).padStart(2, "0");
                        const dd = String(d.getDate()).padStart(2, "0");
                        onDateClick(`${y}-${m}-${dd}`);
                    };

                    return (
                        <div key={idx} className="text-center text-sm">
                            <button
                                type="button"
                                onClick={handleClick}
                                disabled={!inMonth}
                                className={`${cls} ${inMonth ? "cursor-pointer" : "cursor-default"}`}
                            >
                                {d.getDate()}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

