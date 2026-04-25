"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Phone, Mail, MapPin, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatIsoDate } from "@/utility/helper.js";
import { Butterfly_Kids } from "next/font/google";

export default function AppointmentViewModal({ id, open, onClose }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [apt, setApt] = useState(null);

    useEffect(() => {
        if (!open || !id) return;
        const fetchOne = async () => {
            try {
                setLoading(true);
                setError("");
                const data = await apiRequest(`${API_ENDPOINTS.APPOINTMENT_BY_ID}/${id}`, "GET");
                setApt(data?.data || data);
            } catch (e) {
                setError(e.message || "Failed to load appointment");
            } finally {
                setLoading(false);
            }
        };
        fetchOne();
    }, [id, open]);

    if (!open) return null;

    const client = apt?.client || {};
    const clientName = client?.name || apt?.client_name || "-";
    const avatar = client?.profile || client?.profile || "/avatar.png";
    const phone = client?.phone || apt?.phone || "-";
    const email = client?.email || apt?.email || "-";
    const addressLine = [apt?.address, apt?.city, apt?.state, apt?.postal_code]
        .filter(Boolean)
        .join(", ");

    const services = Array.isArray(apt?.services) ? apt.services : [];
    const addons = Array.isArray(apt?.addons) ? apt.addons : [];

    const serviceRows = services.map((sv) => ({
        label: sv?.name_snapshot || sv?.name || "Service",
        amount: Number(sv?.price_snapshot ?? sv?.price ?? 0),
    }));
    const addonRows = addons.map((ad) => ({
        label: ad?.name_snapshot || ad?.name || "Addon",
        amount: Number(ad?.price_snapshot ?? ad?.price ?? 0),
    }));
    const amountRows = [...serviceRows, ...addonRows];

    const originalAmt = Number(apt?.original_amt || 0); //amountRows.reduce((s, r) => s + (r.amount || 0), 0);
    const discountValue = Number(apt?.discount_value || 0);
    const taxPercent = Number(apt?.tax_percent || 0);
    const taxableAmt = Number(apt?.taxable_amt || 0);
    const taxAmt = Number(apt?.tax_amt || 0);
    const totalAmt = Number(apt?.total ?? taxableAmt + taxAmt);

    const start = apt?.start_at ? new Date(apt.start_at) : null;
    const end = apt?.end_at ? new Date(apt.end_at) : null;
    const dateStr = start ? formatIsoDate(apt.start_at, "cccc, dd LLLL", false) : "-";
    const timeStr = start
        ? `${formatIsoDate(apt.start_at, "hh.mm a", false)} ${end ? `- ${formatIsoDate(apt.end_at, "hh.mm a", false)}` : ""}`
        : "-";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-[95%] max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-200">
                {/* Header */}
                <div className="flex items-start justify-between p-4 border-b">
                    
                    <div className="flex flex-col">
                        <div className="grid sm:grid-cols-1 grid-cols-2 gap-3">
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-semibold">Appointment</h2>
                                {apt?.id && (
                                    <span className="text-xs px-2 py-1 rounded-md bg-gray-100 border border-gray-200">ID #{apt.id}</span>
                                )}
                            </div>
                            <div className="flex items-center text-gray-600 text-sm">
                                <Calendar className="w-4 h-4 mr-2" />
                                <span>{dateStr}</span>, <span>{timeStr}</span>
                            </div>
                        </div>
                    </div>

                    <button className="p-2 rounded hover:bg-gray-100" onClick={onClose} aria-label="Close">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5">
                    {loading ? (
                      <div className="text-sm text-gray-500">Loading appointment...</div>
                    ) : error ? (
                      <div className="text-sm text-red-600">{error}</div>
                    ) : (
                        <>
                            <h3 className="text-sm font-semibold text-gray-800 mb-2">Personal Detail</h3>
                            <div className="border rounded-xl p-4 mb-5">
                                <div className="flex items-start gap-3">
                                    <img src={avatar} alt={clientName} className="w-12 h-12 rounded-full object-cover" />
                                    <div className="flex-1">
                                        <div className="font-semibold text-gray-900">{clientName}</div>
                                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 mt-1">
                                            <div className="flex items-center"><Phone className="w-4 h-4 mr-1" /> {phone || "-"}</div>
                                            <div className="flex items-center"><Mail className="w-4 h-4 mr-1" /> {email || "-"}</div>
                                            {addressLine && (
                                                <div className="flex items-center"><MapPin className="w-4 h-4 mr-1" /> {addressLine}</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-4">
                                    <div className="text-gray-900 font-semibold">Services</div>
                                    {services.length > 0 ? (
                                        <ul className="list-disc pl-5 mt-1 text-gray-500 text-sm">
                                            {services.map((sv, i) => (
                                                <li key={sv.service_id || sv.id || sv.name_snapshot || i}>{sv.name_snapshot || sv.name || 'Service'}</li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <div className="text-gray-500 text-sm">-</div>
                                    )}
                                    {addons.length > 0 && (
                                        <>
                                            <div className="text-gray-900 font-semibold mt-2">Addons</div>
                                            <ul className="list-disc pl-5 mt-1 text-gray-500 text-sm">
                                                {addons.map((ad, i) => (
                                                    <li key={ad.addon_id || ad.id || ad.name_snapshot || i}>{ad.name_snapshot || ad.name}</li>
                                                ))}
                                            </ul>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Billing */}
                            <h3 className="text-sm font-semibold text-gray-800 mb-2">Billing Information</h3>
                            <div className="border rounded-xl overflow-hidden mb-5">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 border-b">
                                        <tr className="text-gray-700">
                                            <th className="text-left py-2 px-3">Service(s) / Addon(s)</th>
                                            <th className="text-right py-2 px-3">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {amountRows.map((row, idx) => (
                                            <tr key={idx} className="border-b">
                                                <td className="py-2 px-3">{row.label}</td>
                                                <td className="py-2 px-3 text-right">{row.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="bg-gray-50">
                                            <td className="py-2 px-3 font-medium">Subtotal</td>
                                            <td className="py-2 px-3 text-right">{originalAmt.toFixed(2)}</td>
                                        </tr>
                                        <tr className="bg-gray-50">
                                            <td className="py-2 px-3 font-medium">Discount</td>
                                            <td className="py-2 px-3 text-right">{discountValue.toFixed(2)}</td>
                                        </tr>
                                        <tr className="bg-gray-50">
                                            <td className="py-2 px-3 font-medium">Taxable Amount</td>
                                            <td className="py-2 px-3 text-right">{taxableAmt.toFixed(2)}</td>
                                        </tr>
                                        <tr className="bg-gray-50">
                                            <td className="py-2 px-3 font-medium">Tax ({taxPercent.toFixed(2)}%)</td>
                                            <td className="py-2 px-3 text-right">{taxAmt.toFixed(2)}</td>
                                        </tr>
                                        <tr className="bg-gray-50">
                                            <td className="py-2 px-3 font-semibold">Total</td>
                                            <td className="py-2 px-3 text-right font-semibold">{totalAmt.toFixed(2)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* Actions */}
                            <div className="w-full flex justify-center gap-3 text-sm">
                                {!(apt?.has_invoice) && (
                                    <button
                                        type="button"
                                        onClick={() => router.push(`/invoices/new/${id}`)}
                                        className="px-4 py-1 border rounded-lg text-white bg-purple-600 hover:bg-purple-700"
                                    >
                                        Create Invoice
                                    </button>
                                )}
                                <button type="button" className="px-4 py-1 border rounded-lg text-white bg-purple-600 hover:bg-purple-700">
                                    Payment
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
