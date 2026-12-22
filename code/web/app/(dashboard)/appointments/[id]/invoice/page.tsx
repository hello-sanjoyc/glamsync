"use client";
import { use, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { QueryState } from "@/components/dashboard/QueryState";
import { useAppointmentDetail } from "@/hooks/useAppointments";
import { useClient } from "@/hooks/useClients";
import { useAuthStore } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import { useCreateInvoice } from "@/hooks/useInvoices";
import { getInvoice } from "@/services/invoices.service";
import { toast } from "@/lib/toast";
import { generateInvoicePdf } from "@/lib/invoice-pdf";

interface LineItem {
    id: string;
    description: string;
    qty: number;
    rate: number;
    fromAppointment?: boolean;
}

interface BusinessProfile {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    country: string | null;
}

function mkId() {
    return Math.random().toString(36).slice(2);
}

export default function InvoiceBuilderPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();

    const detailQuery = useAppointmentDetail(id);
    const appt = detailQuery.data?.appointment;
    const items = detailQuery.data?.items ?? [];

    const clientQuery = useClient(appt?.clientId ?? "");
    const client = clientQuery.data;

    const business = useAuthStore((s) => s.business);
    const businessProfileQuery = useQuery<BusinessProfile>({
        queryKey: ["settings", "business"],
        queryFn: () =>
            apiClient.get<BusinessProfile>(endpoints.settings.business),
        enabled: true,
    });
    const biz = businessProfileQuery.data;

    const paymentSettingsQuery = useQuery<{
        taxEnabled: boolean;
        taxPercentage: number;
        acceptOnlinePayments: boolean;
        sendPaymentReceipts: boolean;
    }>({
        queryKey: ["settings", "payment"],
        queryFn: () => apiClient.get(endpoints.settings.payment),
        staleTime: 5 * 60 * 1000,
    });
    const paymentSettings = paymentSettingsQuery.data ?? null;

    const createInvoice = useCreateInvoice();

    const [lineItems, setLineItems] = useState<LineItem[]>([]);
    const [discount, setDiscount] = useState(0);
    const [notes, setNotes] = useState("");
    const seeded = useRef(false);

    // Seed line items once appointment data arrives — only on first load.
    useEffect(() => {
        if (seeded.current || !detailQuery.data) return;
        seeded.current = true;
        const apptItems = detailQuery.data.items;
        if (apptItems.length > 0) {
            setLineItems(
                apptItems.map((item) => ({
                    id: mkId(),
                    description: item.nameSnapshot,
                    qty: item.quantity,
                    rate: item.unitPriceMinor / 100,
                    fromAppointment: true,
                })),
            );
        } else {
            setLineItems([{ id: mkId(), description: "", qty: 1, rate: 0 }]);
        }
    }, [detailQuery.data]);

    function updateItem(
        id: string,
        field: keyof LineItem,
        value: string | number,
    ) {
        setLineItems((prev) =>
            prev.map((item) =>
                item.id === id ? { ...item, [field]: value } : item,
            ),
        );
    }

    function addItem() {
        setLineItems((prev) => [
            ...prev,
            { id: mkId(), description: "", qty: 1, rate: 0 },
        ]);
    }

    function removeItem(id: string) {
        setLineItems((prev) => prev.filter((item) => item.id !== id));
    }

    const subtotal = lineItems.reduce((s, i) => s + i.qty * i.rate, 0);
    const afterDiscount = Math.max(0, subtotal - discount);
    const taxEnabled = paymentSettings?.taxEnabled ?? false;
    const taxPct = paymentSettings?.taxPercentage ?? 0;
    const tax = taxEnabled && taxPct > 0 ? afterDiscount * taxPct / 100 : 0;
    const total = afterDiscount + tax;

    function handleCreate() {
        createInvoice.mutate(
            {
                appointmentId: id,
                items: lineItems.map((i) => ({ description: i.description, qty: i.qty, rate: i.rate })),
                discountMinor: Math.round(discount * 100),
                notes,
            },
            {
                onSuccess: async (invoice) => {
                    try {
                        const [invoiceData, paymentData] = await Promise.all([
                            getInvoice(invoice.id),
                            apiClient.get<{ paymentTerms?: string; cancellationPolicy?: string }>(endpoints.settings.payment),
                        ]);
                        generateInvoicePdf(invoiceData, biz, client ?? null, paymentData);
                    } catch {
                        toast.error("Invoice saved, but could not open PDF.");
                    }
                    router.push(`/appointments/${id}`);
                },
                onError: () => {
                    toast.error("Failed to create invoice");
                },
            },
        );
    }

    if (detailQuery.isLoading || clientQuery.isLoading) {
        return (
            <QueryState
                loading
                error={false}
                retry={() => detailQuery.refetch()}
            />
        );
    }
    if (detailQuery.isError || !appt) {
        return (
            <QueryState
                loading={false}
                error
                retry={() => detailQuery.refetch()}
            />
        );
    }

    const start = new Date(appt.startAt);
    const clientAddress =
        [client?.addressLine1, client?.city, client?.state, client?.postalCode]
            .filter(Boolean)
            .join(", ") || null;
    const bizAddress =
        [biz?.address, biz?.city, biz?.state, biz?.postalCode, biz?.country]
            .filter(Boolean)
            .join(", ") || null;

    return (
        <div className="mx-auto max-w-6xl space-y-6 pb-12">
            {/* Header */}
            <Card className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-[.16em] text-rosePrimary">
                            Invoice Builder
                        </span>
                        <h2 className="font-editorial mt-1 text-3xl font-semibold text-charcoal">
                            New invoice
                        </h2>
                        <p className="mt-1 text-sm text-plumMuted">
                            Hand off each appointment with a polished, on-brand
                            summary.
                        </p>
                    </div>
                    <Link href={`/appointments/${id}`}>
                        <Button variant="outline">
                            <ArrowLeft size={15} />
                            View appointment
                        </Button>
                    </Link>
                </div>

                {/* Meta row */}
                <div className="mt-6 flex flex-wrap gap-8 border-t border-[#f1e8eb] pt-5 text-sm">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.12em] text-plumSoft">
                            Appointment ID
                        </p>
                        <p className="mt-0.5 font-mono text-charcoal">
                            {appt.appointmentNumber}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.12em] text-plumSoft">
                            Appointment Date
                        </p>
                        <p className="mt-0.5 font-semibold text-charcoal">
                            {start.toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })}{" "}
                            {start
                                .toLocaleTimeString("en-GB", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: true,
                                })
                                .toUpperCase()}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.12em] text-plumSoft">
                            Client
                        </p>
                        <p className="mt-0.5 font-semibold text-charcoal">
                            {appt.clientName}
                        </p>
                    </div>
                </div>
            </Card>

            {/* Bill To / From */}
            <div className="grid gap-6 sm:grid-cols-2">
                <Card className="p-6">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Bill To
                    </p>
                    {client ? (
                        <div className="space-y-1 text-sm text-charcoal">
                            <p className="text-base font-semibold">
                                {client.fullName}
                            </p>
                            {client.email && (
                                <p className="text-plumSoft">{client.email}</p>
                            )}
                            {client.normalizedPhone && (
                                <p className="text-plumSoft">
                                    {client.normalizedPhone}
                                </p>
                            )}
                            {clientAddress && (
                                <p className="text-plumSoft">{clientAddress}</p>
                            )}
                        </div>
                    ) : (
                        <p className="text-sm text-plumSoft">
                            Client info unavailable
                        </p>
                    )}
                </Card>

                <Card className="p-6">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        From
                    </p>
                    <div className="space-y-1 text-sm text-charcoal">
                        <p className="text-base font-semibold">
                            {biz?.name ?? business?.businessName ?? "—"}
                        </p>
                        {biz?.email && (
                            <p className="text-plumSoft">{biz.email}</p>
                        )}
                        {biz?.phone && (
                            <p className="text-plumSoft">{biz.phone}</p>
                        )}
                        {bizAddress && (
                            <p className="text-plumSoft">{bizAddress}</p>
                        )}
                    </div>
                </Card>
            </div>

            {/* Items */}
            <Card className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                    Items
                </p>
                <p className="mt-0.5 mb-5 text-xs text-plumMuted">
                    Services and add-ons pulled from the appointment
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-sm">
                        <thead>
                            <tr className="border-b border-[#f1e8eb] text-left">
                                <th className="pb-3 pr-3 w-[50%] font-semibold text-charcoal">Item(s)</th>
                                <th className="pb-3 pr-3 w-[10%] text-center font-semibold text-charcoal">Qty</th>
                                <th className="pb-3 pr-3 w-[15%] text-right font-semibold text-charcoal">Rate</th>
                                <th className="pb-3 pr-3 w-[15%] text-right font-semibold text-charcoal">Total</th>
                                <th className="pb-3 w-[10%] text-center font-semibold text-charcoal">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f1e8eb]">
                            {lineItems.map((item) => {
                                const lineTotal = item.qty * item.rate;
                                return (
                                    <tr key={item.id}>
                                        <td className="py-3 pr-3">
                                            <Input
                                                value={item.description}
                                                onChange={(e) =>
                                                    updateItem(
                                                        item.id,
                                                        "description",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Item description"
                                                className="text-sm"
                                            />
                                        </td>
                                        <td className="py-3 pr-3">
                                            <Input
                                                type="number"
                                                min={1}
                                                value={item.qty}
                                                onChange={(e) =>
                                                    updateItem(
                                                        item.id,
                                                        "qty",
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="text-center text-sm"
                                            />
                                        </td>
                                        <td className="py-3 pr-3">
                                            <Input
                                                type="text"
                                                inputMode="numeric"
                                                value={item.rate}
                                                readOnly={item.fromAppointment}
                                                onChange={(e) => {
                                                    if (item.fromAppointment) return;
                                                    const v = e.target.value.replace(/[^0-9.]/g, "");
                                                    updateItem(item.id, "rate", v === "" ? 0 : Number(v));
                                                }}
                                                className={`text-right text-sm ${item.fromAppointment ? "cursor-default bg-[#faf6f8] text-plumSoft" : ""}`}
                                            />
                                        </td>
                                        <td className="py-3 pr-3 text-right font-semibold text-charcoal">
                                            {lineTotal.toFixed(2)}
                                        </td>
                                        <td className="py-3 text-center">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeItem(item.id)
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-500 hover:bg-red-50"
                                            >
                                                <Trash2 size={12} />
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={addItem}
                        className="flex items-center gap-1.5 rounded-xl border border-dashed border-rosePrimary px-4 py-2 text-sm font-semibold text-rosePrimary hover:bg-rosePrimary/5"
                    >
                        <Plus size={14} />
                        Add item
                    </button>
                    <div className="flex items-center gap-3 text-sm text-charcoal">
                        <span className="text-plumSoft">Discount</span>
                        <Input
                            type="number"
                            min={0}
                            value={discount}
                            onChange={(e) =>
                                setDiscount(Number(e.target.value))
                            }
                            className="w-28 text-right text-sm"
                        />
                    </div>
                </div>
            </Card>

            {/* Notes + Summary */}
            <div className="grid gap-6 sm:grid-cols-2">
                <Card className="p-6">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[.14em] text-plumSoft">
                        Notes (Optional)
                    </p>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Enter invoice notes, terms or instructions"
                        rows={5}
                        className="w-full resize-none rounded-xl border border-[#e8dce0] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-2 focus:ring-rosePrimary/10"
                    />
                </Card>

                <Card className="p-6 flex flex-col justify-between">
                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-plumMuted">Sub-total</span>
                            <span className="font-semibold text-charcoal">
                                {subtotal.toFixed(2)}
                            </span>
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between">
                                <span className="text-plumMuted">Discount</span>
                                <span className="font-semibold text-charcoal">
                                    -{discount.toFixed(2)}
                                </span>
                            </div>
                        )}
                        {taxEnabled && taxPct > 0 && (
                            <div className="flex justify-between">
                                <span className="text-plumMuted">Tax ({taxPct}%)</span>
                                <span className="font-semibold text-charcoal">
                                    {tax.toFixed(2)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-[#f1e8eb] pt-3 text-base">
                            <span className="font-bold text-charcoal">
                                Total payable
                            </span>
                            <span className="font-bold text-charcoal">
                                {total.toFixed(2)}
                            </span>
                        </div>
                    </div>

                    <Button
                        className="mt-6 w-full"
                        onClick={handleCreate}
                        disabled={createInvoice.isPending}
                    >
                        {createInvoice.isPending
                            ? "Creating…"
                            : "Create invoice"}
                    </Button>
                </Card>
            </div>
        </div>
    );
}
