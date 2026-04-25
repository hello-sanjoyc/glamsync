"use client";

import { MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { formatIsoDate, capitaliseFirstLetter } from "@/utility/helper.js";

export default function CalendarAppointmentView({ monthDate, appointments = [], apptIndex, setApptIndex }) {
    const monthLabel = (dateObj) =>
        dateObj.toLocaleDateString(undefined, { month: "long", year: "numeric" }).toUpperCase();

    const total = Array.isArray(appointments) ? appointments.length : 0;
    const disabled = total === 0;
    const current = total > 0 ? appointments[Math.min(apptIndex, total - 1)] : null;

    const primaryService = current && Array.isArray(current.services) && current.services.length > 0 ? current.services[0] : null;
    const serviceName = primaryService?.name_snapshot || "Service";
    const addonNames = current && Array.isArray(current.addons) ? current.addons.map((ad) => ad.name_snapshot).filter(Boolean) : [];

    const niceStatus = (current?.status || "").toString().toLowerCase();
    const statusMap = { booked: "Booked", pending: "Pending", completed: "Completed", cancelled: "Cancelled" };
    const statusLabel = statusMap[niceStatus] || (current?.status ? String(current.status) : "Booked");
    const statusStyle =
        niceStatus === "completed"
            ? "bg-green-100 text-green-700"
            : niceStatus === "pending"
            ? "bg-amber-100 text-amber-700"
            : niceStatus === "cancelled"
            ? "bg-red-100 text-red-700"
            : "bg-lime-100 text-lime-700";

    const displayDate = current?.start_at ? formatIsoDate(current.start_at, "LLL dd, yyyy", false) : "-";
    const displayTime = current?.start_at ? formatIsoDate(current.start_at, "h:mm a", false) : "-";
    const amount = current?.total ?? primaryService?.price_snapshot ?? current?.subtotal ?? "";
    const amountStr = amount !== "" ? `Rs ${amount}` : "";

    return (
        <div className="bg-white rounded-xl p-5 border border-purple-200">
            <div className="mb-2">
                <h3 className="font-semibold text-gray-800">Appointments on {capitaliseFirstLetter(monthLabel(monthDate))}</h3>
                <div className="flex items-center justify-between mt-2">
                    <button
                        type="button"
                        onClick={() => !disabled && setApptIndex((i) => (i - 1 + total) % total)}
                        disabled={disabled}
                        className={`inline-flex items-center px-2 py-1 text-[10px] rounded hover:bg-gray-100 ${disabled ? "opacity-50 cursor-not-allowed text-gray-400" : "text-gray-700"}`}
                        aria-label="Previous appointment"
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                    </button>
                    {total > 0 && (
                        <div className="text-[10px] text-gray-500">{`${Math.min(apptIndex + 1, total)} / ${total}`}</div>
                    )}
                    <button
                        type="button"
                        onClick={() => !disabled && setApptIndex((i) => (i + 1) % total)}
                        disabled={disabled}
                        className={`inline-flex items-center px-2 py-1 text-[10px] rounded hover:bg-gray-100 ${disabled ? "opacity-50 cursor-not-allowed text-gray-400" : "text-gray-700"}`}
                        aria-label="Next appointment"
                    >
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                    </button>
                </div>
            </div>

            {total > 0 ? (
                <div className="relative">
                    <div className="border border-purple-100 rounded-lg p-4 text-sm bg-white">
                        <div className="flex items-start justify-between mb-1">
                            <div className="text-gray-800 font-bold">{displayDate}</div>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusStyle} border-current`}>{statusLabel}</span>
                        </div>
                        <div className="flex items-center justify-between text-gray-600 mb-3">
                            <div className="text-xs">{displayTime}</div>
                            <div className="font-medium text-gray-900">{amountStr}</div>
                        </div>
                        <div className="mb-2">
                            <div className="text-gray-900 font-semibold">{serviceName}</div>
                            {addonNames.length > 0 && (
                                <ul className="list-disc pl-5 mt-1 text-gray-700 text-xs">
                                    {addonNames.map((n, i) => (
                                        <li key={i}>{n}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="flex items-start text-gray-800">
                            <MapPin className="w-6 h-6 mr-2 text-gray-500 mt-0.5" />
                            <span className="text-sm">
                                {current?.address || ""}
                                {current?.city ? `, ${current.city}` : ""}
                                {current?.state ? `, ${current.state}` : ""}
                                {current?.postal_code ? `, ${current.postal_code}` : ""}
                            </span>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="text-sm text-red-500">No appointments for {capitaliseFirstLetter(monthLabel(monthDate))}</div>
            )}
        </div>
    );
}

