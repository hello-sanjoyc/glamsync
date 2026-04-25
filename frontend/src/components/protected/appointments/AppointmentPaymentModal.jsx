"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { showSuccess } from "../common/AxToastMessage";

export default function AppointmentPaymentModal({ open, onClose, invoiceId }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        originalAmt: 0,
        discountValue: 0,
        taxableAmt: 0,
        taxPercent: 0,
        taxAmt: 0,
        totalAmt: 0,
        receivedAmount: 0,
        amountToPay: 0,
        appointment_id: 0,
        payment_amount: "",
        payment_mode: "Cash",
        payment_date: "",
        payment_ref_no: "",
        payment_ref_date: "",
        bank_name: "",
    });

    useEffect(() => {
        if (!open || !invoiceId) return;

        const today = new Date().toISOString().split("T")[0];
        setForm((f) => ({
            ...f,
            payment_date: today,
            payment_ref_date: today,
        }));

        const fetchPayment = async () => {
            try {
                setLoading(true);
                const resp = await apiRequest(
                    `${API_ENDPOINTS.APPOINTMENT_PAYMENT}/${invoiceId}`,
                    "GET"
                );
                const appt = resp?.data || resp;

                if (!appt) return;

                const invoice = appt.invoice || {};
                const payments = appt.payments || [];

                // Prefer backend-provided total if present
                const totalReceivedFromApi =
                    appt.total_received ?? appt.data?.total_received;

                const paidSum =
                    totalReceivedFromApi != null
                        ? Number(totalReceivedFromApi)
                        : Array.isArray(payments)
                        ? payments.reduce(
                              (sum, p) =>
                                  sum + Number(p?.payment_amount ?? 0),
                              0
                          )
                        : 0;

                const originalAmt = Number(invoice.original_amt || 0);
                const discountValue = Number(invoice.discount_value || 0);
                const taxableAmt = Number(invoice.taxable_amt || 0);
                const taxPercent = Number(invoice.tax_rate || 0);
                const taxAmt = Number(invoice.tax_amt || 0);
                const totalAmt = Number(invoice.total_amt || 0);
                const receivedAmount = paidSum;
                const amountToPay = Math.max(totalAmt - receivedAmount, 0);

                setForm((f) => ({
                    ...f,
                    originalAmt,
                    discountValue,
                    taxableAmt,
                    taxPercent,
                    taxAmt,
                    totalAmt,
                    receivedAmount,
                    amountToPay,
                    payment_amount: amountToPay.toString(),
                    appointment_id: invoice.appointment_id,
                    payment_mode: "Cash",
                    payment_date: today,
                    payment_ref_no: "",
                    payment_ref_date: today,
                    bank_name: "",
                }));
            } catch (err) {
                setError("Failed to load payment details");
            } finally {
                setLoading(false);
            }
        };

        fetchPayment();
    }, [open, invoiceId]);

    if (!open) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((f) => ({ ...f, [name]: value }));
    };

    const formatCurrency = (value) =>
        `Rs ${Number(value || 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    const summaryRows = [
        { label: "Total Charge", value: formatCurrency(form.originalAmt) },
        { label: "Discount", value: formatCurrency(form.discountValue) },
        { label: "Taxable Amount", value: formatCurrency(form.taxableAmt) },
        {
            label: `Tax Amount (${form.taxPercent.toFixed(2)}%)`,
            value: formatCurrency(form.taxAmt),
        },
        { label: "Payable Amount", value: formatCurrency(form.totalAmt) },
        {
            label: "Amount Received",
            value: formatCurrency(form.receivedAmount),
        },
        { label: "Amount to Pay", value: formatCurrency(form.amountToPay) },
    ];

    const inputClasses =
        "rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm text-slate-700 transition focus:border-fuchsia-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-200";
    const labelPillClasses =
        "text-xs uppercase tracking-[0.3em] text-slate-400";

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!invoiceId) return;

        const paymentVal = Number(form.payment_amount);
        if (isNaN(paymentVal) || paymentVal <= 0) {
            setError("Enter a valid payment amount greater than zero");
            return;
        }
        if (paymentVal > form.amountToPay) {
            setError(`Payment cannot exceed ${form.amountToPay.toFixed(2)}`);
            return;
        }

        const isCash = form.payment_mode.toUpperCase() === "CASH";
        if (
            !isCash &&
            (!form.payment_ref_no || !form.payment_ref_date || !form.bank_name)
        ) {
            setError(
                "Please fill Cheque/DD Ref No, Date, and Bank Name for non-cash payments."
            );
            return;
        }

        try {
            setLoading(true);
            setError("");
            const payload = { invoice_id: invoiceId, ...form };
            const payment_receipt = await apiRequest(
                API_ENDPOINTS.APPOINTMENT_PAYMENT,
                "POST",
                payload
            );
            onClose?.();
            // Refresh the appointment details page to reflect latest totals/payments
            if (typeof window !== "undefined") {
                setTimeout(() => window.location.reload(), 0);
            }
            showSuccess(payment_receipt?.message);
        } catch (err) {
            setError(err.message || "Payment update failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
            <div
                className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
                onClick={onClose}
            />
            <div className="relative w-full max-w-4xl">
                <div className="pointer-events-none absolute -inset-10 -z-10 bg-gradient-to-r from-fuchsia-200/60 via-white to-indigo-200/60 blur-3xl" />
                <div className="relative overflow-hidden rounded-[32px] bg-white/95 p-1 shadow-2xl ring-1 ring-black/5">
                    <div className="rounded-[28px] bg-white/95 p-6 sm:p-8">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <p className={labelPillClasses}>Payment</p>
                                <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                                    Record payment
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    Capture received funds with the same polish
                                    as the rest of your new flows.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="mt-6 space-y-6 text-sm"
                        >
                            {error && (
                                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                                    {error}
                                </div>
                            )}

                            <div>
                                <p className={labelPillClasses}>
                                    Invoice summary
                                </p>
                                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                    {summaryRows.map((row) => (
                                        <div
                                            key={row.label}
                                            className="rounded-2xl border border-slate-100 bg-white/70 px-4 py-3 shadow-inner"
                                        >
                                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                                                {row.label}
                                            </p>
                                            <p className="mt-2 text-lg font-semibold text-slate-900">
                                                {row.value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <p className={labelPillClasses}>
                                    Payment details
                                </p>
                                <div className="mt-4 grid gap-4 md:grid-cols-3">
                                    <div className="md:col-span-1">
                                        <label className="text-sm font-semibold text-slate-700">
                                            Amount to pay
                                        </label>
                                        <input
                                            type="number"
                                            name="payment_amount"
                                            min="0"
                                            max={form.amountToPay}
                                            value={form.payment_amount}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (
                                                    Number(val) >
                                                    form.amountToPay
                                                )
                                                    return;
                                                setForm((f) => ({
                                                    ...f,
                                                    payment_amount: val,
                                                }));
                                            }}
                                            className={`mt-2 w-full ${inputClasses}`}
                                        />
                                    </div>
                                    <div className="md:col-span-1">
                                        <label className="text-sm font-semibold text-slate-700">
                                            Payment mode
                                        </label>
                                        <select
                                            name="payment_mode"
                                            value={form.payment_mode}
                                            onChange={handleChange}
                                            className={`mt-2 w-full ${inputClasses}`}
                                        >
                                            <option>Cash</option>
                                            <option>Cheque</option>
                                            <option>Demand Draft</option>
                                            <option>Net Banking</option>
                                            <option>UPI</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-1">
                                        <label className="text-sm font-semibold text-slate-700">
                                            Payment date
                                        </label>
                                        <input
                                            type="date"
                                            name="payment_date"
                                            value={form.payment_date}
                                            onChange={handleChange}
                                            className={`mt-2 w-full ${inputClasses}`}
                                        />
                                    </div>
                                </div>

                                {!["CASH"].includes(
                                    form.payment_mode.toUpperCase()
                                ) && (
                                    <div className="mt-4 grid gap-4 md:grid-cols-3">
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700">
                                                Cheque/DD/Ref no.
                                            </label>
                                            <input
                                                name="payment_ref_no"
                                                value={form.payment_ref_no}
                                                onChange={handleChange}
                                                className={`mt-2 w-full ${inputClasses}`}
                                                placeholder="Enter reference number"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700">
                                                Cheque / DD date
                                            </label>
                                            <input
                                                type="date"
                                                name="payment_ref_date"
                                                value={form.payment_ref_date}
                                                onChange={handleChange}
                                                className={`mt-2 w-full ${inputClasses}`}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm font-semibold text-slate-700">
                                                Bank name
                                            </label>
                                            <input
                                                name="bank_name"
                                                value={form.bank_name}
                                                onChange={handleChange}
                                                className={`mt-2 w-full ${inputClasses}`}
                                                placeholder="Enter bank name"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="inline-flex items-center justify-center rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white"
                                >
                                    Close
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-fuchsia-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading ? "Saving..." : "Record payment"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
