"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { formatIsoDate } from "@/utility/helper.js";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import {
    showSuccess,
    showWarning,
} from "@/components/protected/common/AxToastMessage.jsx";

const DISCOUNT_LIMIT_MESSAGE = "Discount cannot exceed the sub-total";

export default function NewInvoicePage() {
    const { theme } = useTheme();
    const { appointmentId } = useParams();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [appointment, setAppointment] = useState(null);
    const [artist, setArtist] = useState(null);

    const [items, setItems] = useState([]);
    const [discount, setDiscount] = useState(0);
    const [discountError, setDiscountError] = useState("");
    const [taxPercentDefault, setTaxPercentDefault] = useState(18);
    const [notes, setNotes] = useState("");

    const cardClasses =
        "rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10";
    const inputBaseClasses =
        "rounded-2xl border border-slate-200/80 bg-white/70 px-3 py-2 text-sm text-slate-700 transition focus:border-fuchsia-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-200 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100";
    const appointmentLink =
        appointmentId && String(appointmentId).length
            ? `/appointments/${appointmentId}`
            : "/appointments";

    useEffect(() => {
        const fetchAll = async () => {
            try {
                setLoading(true);
                setError("");
                const aptResp = await apiRequest(
                    `${API_ENDPOINTS.APPOINTMENT_BY_ID}/${appointmentId}`,
                    "GET"
                );
                const apt = aptResp?.data || aptResp;
                setAppointment(apt || null);

                // Prefill items from services and addons if present
                const primary = Array.isArray(apt?.services)
                    ? apt.services
                    : [];
                const addons = Array.isArray(apt?.addons) ? apt.addons : [];
                const preloaded = [
                    ...primary.map((s) => ({
                        description: s.name_snapshot || "Service",
                        qty: 1,
                        rate: Number(s.price_snapshot || 0),
                        taxPercent: Number(
                            apt?.tax_percent ?? taxPercentDefault
                        ),
                    })),
                    ...addons.map((a) => ({
                        description: a.name_snapshot || "Addon",
                        qty: 1,
                        rate: Number(a.price_snapshot || 0),
                        taxPercent: Number(
                            apt?.tax_percent ?? taxPercentDefault
                        ),
                    })),
                ];
                setItems(
                    preloaded.length
                        ? preloaded
                        : [
                              {
                                  description: "",
                                  qty: 1,
                                  rate: 0,
                                  taxPercent: taxPercentDefault,
                              },
                          ]
                );

                // Load current artist profile
                try {
                    const profile = await apiRequest(
                        API_ENDPOINTS.PROFILE,
                        "GET"
                    );
                    setArtist(profile?.artist || profile);
                } catch (_) {
                    setArtist(null);
                }
            } catch (e) {
                setError(e.message || "Failed to load data");
            } finally {
                setLoading(false);
            }
        };
        if (appointmentId) fetchAll();
    }, [appointmentId, taxPercentDefault]);

    const totals = useMemo(() => {
        const rows = items.map((it) => {
            const qty = Number(it.qty || 0);
            const rate = Number(it.rate || 0);
            const taxP = Number(it.taxPercent || 0);
            const taxable = qty * rate;
            const taxAmt = (taxable * taxP) / 100;
            const total = taxable + taxAmt;
            return { taxable, taxP, taxAmt, total };
        });
        const amount = rows.reduce((s, r) => s + r.taxable, 0); // pre-discount taxable
        let taxAmount = rows.reduce((s, r) => s + r.taxAmt, 0); // pre-discount tax
        const gross = rows.reduce((s, r) => s + r.total, 0); // pre-discount gross
        const discountNum = Number(discount || 0);

        // Discount reduces taxable proportionally; recompute tax accordingly
        const discountedTaxable = Math.max(amount - discountNum, 0);
        let taxAfterDiscount = 0;
        if (amount > 0) {
            taxAfterDiscount = rows.reduce((sum, r) => {
                const share = r.taxable / amount;
                const rowDiscount = discountNum * share;
                const rowTaxableAfter = Math.max(r.taxable - rowDiscount, 0);
                return sum + (rowTaxableAfter * r.taxP) / 100;
            }, 0);
        }
        // Round tax values to 2 decimals as requested
        taxAmount = Number(taxAmount.toFixed(2));
        taxAfterDiscount = Number(taxAfterDiscount.toFixed(2));
        const totalPayable = Number(
            (discountedTaxable + taxAfterDiscount).toFixed(2)
        );

        return {
            amount,
            taxAmount,
            gross,
            discount: discountNum,
            discountedTaxable,
            taxAfterDiscount,
            totalPayable,
        };
    }, [items, discount]);

    const handleDiscountChange = (value) => {
        const numericValue = Number(value);
        if (Number.isNaN(numericValue) || numericValue < 0) {
            setDiscount(0);
            setDiscountError("");
            return;
        }
        const cappedValue = Math.min(numericValue, Math.max(totals.amount, 0));
        setDiscount(cappedValue);
        setDiscountError(
            numericValue > totals.amount
                ? DISCOUNT_LIMIT_MESSAGE
                : ""
        );
    };

    useEffect(() => {
        if (discount > totals.amount) {
            setDiscount(Math.max(totals.amount, 0));
            setDiscountError(DISCOUNT_LIMIT_MESSAGE);
        } else if (discountError && discount <= totals.amount) {
            setDiscountError("");
        }
    }, [discount, totals.amount, discountError]);

    const client = appointment?.client || {};
    const clientName = client?.name || appointment?.client_name || "-";
    const clientEmail = client?.email || appointment?.email || "-";
    const clientPhone = client?.phone || appointment?.phone || "-";
    const clientAddress = [
        appointment?.address_line1,
        appointment?.address_line2,
        appointment?.city,
        appointment?.postal_code,
    ]
        .filter(Boolean)
        .join(", ");

    // Use PROFILE keys: name, email, brand_name, logo_url, handle, country
    const artistName = artist?.name || "-";
    const brandName = artist?.brand_name || "-";
    const artistEmail = artist?.email || "-";
    const artistHandle = artist?.handle || "";
    const artistLogoUrl = artist?.logo_url || "";
    const artistCountry = artist?.country || "";
    const artistPhone = artist?.isd_code + artist?.phone || "-";
    const artistAddress = [
        artist?.address_line1,
        artist?.address_line2,
        artist?.city,
        artist?.postal_code,
        artistCountry,
    ]
        .filter(Boolean)
        .join(", ");

    const updateItem = (idx, key, value) => {
        setItems((prev) =>
            prev.map((it, i) => (i === idx ? { ...it, [key]: value } : it))
        );
    };
    const addItem = () =>
        setItems((prev) => [
            ...prev,
            { description: "", qty: 1, rate: 0, taxPercent: taxPercentDefault },
        ]);
    const removeItem = (idx) => {
        setItems((prev) => {
            if (prev.length <= 1) {
                showWarning("At least one invoice item is required.", {
                    autoClose: 3000,
                    toastId: "invoice-item-required",
                });
                return prev;
            }
            return prev.filter((_, i) => i !== idx);
        });
    };

    const handleSave = async () => {
        try {
            setLoading(true);
            setError("");
            const payload = {
                appointment_id: appointmentId,
                client: {
                    name: clientName,
                    email: clientEmail,
                    phone: clientPhone,
                    address: clientAddress,
                },
                artist: {
                    name: artistName,
                    brand_name: brandName,
                    email: artistEmail,
                    handle: artistHandle,
                    logo_url: artistLogoUrl,
                    country: artistCountry,
                    phone: artistPhone,
                    address: artistAddress,
                },
                items,
                discount: Number(discount || 0),
                totals,
                notes,
            };
            const invoice = await apiRequest(
                API_ENDPOINTS.APPOINTMENT_INVOICE,
                "POST",
                payload
            );
            showSuccess(invoice?.message || "Invoice created successfully");
            setTimeout(
                () => router.push(`/appointments/${appointmentId}`),
                3000
            );
        } catch (e) {
            setError(e.message || "Failed to create invoice");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={theme}>
            <div className="relative min-h-screen bg-slate-50/80 px-4 py-10 dark:bg-slate-950">
                <div className="pointer-events-none absolute inset-0 -z-10">
                    <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-r from-fuchsia-200/70 via-white to-indigo-200/60 blur-3xl dark:from-fuchsia-900/30 dark:via-slate-950 dark:to-indigo-900/30" />
                </div>
                <div className="mx-auto max-w-6xl space-y-8">
                    <header className="rounded-[32px] bg-white/90 p-6 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900/80 dark:ring-white/10">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Invoice builder
                                </p>
                                <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    New invoice
                                </h1>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Hand off each appointment with a polished,
                                    on-brand summary.
                                </p>
                                <dl className="mt-5 grid gap-4 text-sm text-slate-500 dark:text-slate-300 sm:grid-cols-3">
                                    <div>
                                        <dt className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            Appointment ID
                                        </dt>
                                        <dd className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                                            {appointmentId || "—"}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            Appointment date
                                        </dt>
                                        <dd className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                                            {appointment?.start_at
                                                ? formatIsoDate(
                                                      appointment.start_at,
                                                      "dd-MMM-yyyy h:mm a",
                                                      false
                                                  )
                                                : "—"}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                            Client
                                        </dt>
                                        <dd className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                                            {clientName}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                            <div className="flex flex-col items-start gap-3 sm:items-end">
                                <Link
                                    href={appointmentLink}
                                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 dark:shadow-fuchsia-900/50"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    View appointment
                                </Link>
                                {loading && (
                                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                                        Fetching details...
                                    </span>
                                )}
                            </div>
                        </div>
                    </header>

                    {error && (
                        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-200">
                            {error}
                        </p>
                    )}

                    <section className="grid gap-6 md:grid-cols-2">
                        <div className={cardClasses}>
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                Bill to
                            </p>
                            <div className="mt-4 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {clientName}
                                </p>
                                <p>{clientEmail}</p>
                                <p>{clientPhone}</p>
                                <p className="text-slate-500 dark:text-slate-400">
                                    {clientAddress || "-"}
                                </p>
                            </div>
                        </div>
                        <div className={cardClasses}>
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                From
                            </p>
                            <div className="mt-4 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {artistName}
                                </p>
                                <p>{brandName}</p>
                                <p>{artistEmail}</p>
                                <p>{artistPhone}</p>
                                <p className="text-slate-500 dark:text-slate-400">
                                    {artistAddress || "-"}
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className={`${cardClasses} space-y-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Items
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Services and addons pulled from the
                                    appointment
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-3xl border border-slate-100 bg-white/60 dark:border-slate-800 dark:bg-slate-950/30">
                            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                <thead className="bg-slate-50/70 text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
                                    <tr>
                                        <th className="py-3 px-4 text-left font-semibold">
                                            Item(s)
                                        </th>
                                        <th className="py-3 px-4 text-center font-semibold">
                                            Qty
                                        </th>
                                        <th className="py-3 px-4 text-right font-semibold">
                                            Rate
                                        </th>
                                        <th className="py-3 px-4 text-right font-semibold">
                                            Taxable
                                        </th>
                                        <th className="py-3 px-4 text-center font-semibold">
                                            GST %
                                        </th>
                                        <th className="py-3 px-4 text-right font-semibold">
                                            GST Amt.
                                        </th>
                                        <th className="py-3 px-4 text-right font-semibold">
                                            Total
                                        </th>
                                        <th className="py-3 px-4 text-center font-semibold">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {items.map((it, idx) => {
                                        const qty = Number(it.qty || 0);
                                        const rate = Number(it.rate || 0);
                                        const tP = Number(it.taxPercent || 0);
                                        const taxable = qty * rate;
                                        const gstAmt = (taxable * tP) / 100;
                                        const total = taxable + gstAmt;
                                        return (
                                            <tr
                                                key={idx}
                                                className="bg-white/60 text-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
                                            >
                                                <td className="py-3 px-4 align-top">
                                                    <input
                                                        value={it.description}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                idx,
                                                                "description",
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-full ${inputBaseClasses}`}
                                                        placeholder="Service / Addon name"
                                                    />
                                                </td>
                                                <td className="py-3 px-4 text-center align-top">
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={it.qty}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                idx,
                                                                "qty",
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-20 text-center ${inputBaseClasses}`}
                                                    />
                                                </td>
                                                <td className="py-3 px-4 text-right align-top">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        value={it.rate}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                idx,
                                                                "rate",
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-24 text-right ${inputBaseClasses}`}
                                                    />
                                                </td>
                                                <td className="py-3 px-4 text-right align-top font-semibold text-slate-900 dark:text-white">
                                                    {taxable.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-center align-top">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        value={it.taxPercent}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                idx,
                                                                "taxPercent",
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-24 text-center ${inputBaseClasses}`}
                                                    />
                                                </td>
                                                <td className="py-3 px-4 text-right align-top font-semibold text-slate-900 dark:text-white">
                                                    {gstAmt.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-right align-top font-semibold text-slate-900 dark:text-white">
                                                    {total.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-center align-top">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeItem(idx)
                                                        }
                                                        className="inline-flex items-center rounded-full border border-transparent bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 transition hover:border-red-100 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/20"
                                                    >
                                                        <Trash2 className="mr-1 h-4 w-4" />
                                                        Remove
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={addItem}
                                className="inline-flex items-center gap-2 rounded-full border border-dashed border-fuchsia-300 px-4 py-2 text-sm font-semibold text-fuchsia-600 transition hover:border-fuchsia-400 hover:bg-fuchsia-50/60 dark:border-fuchsia-500/60 dark:text-fuchsia-200 dark:hover:border-fuchsia-400"
                            >
                                <Plus className="h-4 w-4" />
                                Add item
                            </button>
                            {/* <p className="text-xs text-slate-400 dark:text-slate-500">
                                Need at least one line item
                            </p> */}
                            <div className="flex flex-col items-end gap-1 text-sm text-slate-500 dark:text-slate-400">
                                <div className="flex items-center gap-2">
                                    <span>Discount</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        max={Math.max(totals.amount, 0)}
                                        value={discount}
                                        onChange={(e) =>
                                            handleDiscountChange(e.target.value)
                                        }
                                        className={`w-60 text-right ${inputBaseClasses}`}
                                    />
                                </div>
                                {discountError && (
                                    <span className="text-xs text-red-500">
                                        {discountError}
                                    </span>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className={`${cardClasses} space-y-6`}>
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <p className="text-xs uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500">
                                    Notes (optional)
                                </p>
                                <textarea
                                    className={`mt-3 min-h-[120px] w-full resize-none ${inputBaseClasses}`}
                                    placeholder="Enter invoice notes, terms or instructions"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </div>
                            <div className="rounded-3xl bg-white/80 p-4 text-sm text-slate-600 shadow-inner dark:bg-slate-900/60 dark:text-slate-200">
                                <div className="flex items-center justify-between py-2">
                                    <span>Sub-total</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {totals.amount.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2">
                                    <span>Discount</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {totals.discount.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2">
                                    <span>Taxable amount</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {totals.discountedTaxable.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2">
                                    <span>Tax</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {totals.taxAfterDiscount.toFixed(2)}
                                    </span>
                                </div>
                                <div className="my-2 border-t border-dashed border-slate-200 dark:border-slate-700" />
                                <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900 dark:text-white">
                                    <span>Total payable</span>
                                    <span>
                                        {totals.totalPayable.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={loading}
                                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-fuchsia-900/50"
                            >
                                {loading ? "Saving..." : "Create invoice"}
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
