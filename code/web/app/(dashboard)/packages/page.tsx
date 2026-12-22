"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Gift, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { QueryState } from "@/components/dashboard/QueryState";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { usePackages, useCreatePackage, useUpdatePackage } from "@/hooks/usePackages";
import { useServices } from "@/hooks/useServices";
import { formatCurrency } from "@/lib/format";
import type { Package } from "@/types/package";

const CARD_BACKGROUNDS = ["bg-[#f8e5ec]", "bg-[#fcf0e4]", "bg-[#f2e9f2]"];

const packageSchema = z.object({
  name: z.string().min(1, "Package name is required"),
  price: z.coerce
    .number({ error: "Enter a price" })
    .nonnegative("Price cannot be negative"),
  validityDays: z.coerce.number().int().positive("Must be at least 1 day").optional().or(z.literal(0).transform(() => undefined)),
  description: z.string().optional(),
});

// z.coerce turns the DOM's strings into numbers on submit, so the form's input
// and output types differ. useForm takes both: PackageInput for register/reset,
// PackageFields for the submit handler.
type PackageInput = z.input<typeof packageSchema>;
type PackageFields = z.output<typeof packageSchema>;

export default function PackagesPage() {
  const query = usePackages();
  const servicesQuery = useServices();
  const createPackage = useCreatePackage();
  const updatePackage = useUpdatePackage();

  const [open, setOpen] = useState(false);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceError, setServiceError] = useState("");

  const [editing, setEditing] = useState<Package | null>(null);
  const [editServiceIds, setEditServiceIds] = useState<string[]>([]);
  const [editServiceError, setEditServiceError] = useState("");

  const addForm = useForm<PackageInput, unknown, PackageFields>({
    resolver: zodResolver(packageSchema),
  });
  const editForm = useForm<PackageInput, unknown, PackageFields>({
    resolver: zodResolver(packageSchema),
  });

  const servicesById = new Map((servicesQuery.data ?? []).map((s) => [s.id, s]));

  function toggleService(id: string) {
    setSelectedServiceIds((cur) =>
      cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id],
    );
    setServiceError("");
  }

  function toggleEditService(id: string) {
    setEditServiceIds((cur) =>
      cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id],
    );
    setEditServiceError("");
  }

  function onAdd(values: PackageFields) {
    if (selectedServiceIds.length === 0) { setServiceError("Select at least one service"); return; }
    createPackage.mutate(
      {
        name: values.name,
        priceMinor: Math.round(values.price * 100),
        validityDays: values.validityDays || undefined,
        description: values.description || undefined,
        items: selectedServiceIds.map((serviceId) => ({ serviceId })),
      },
      {
        onSuccess: () => {
          setOpen(false);
          setSelectedServiceIds([]);
          setServiceError("");
          addForm.reset();
        },
      },
    );
  }

  function openEdit(pkg: Package) {
    setEditing(pkg);
    setEditServiceIds(pkg.items.map((i) => i.serviceId));
    setEditServiceError("");
    editForm.reset({
      name: pkg.name,
      price: pkg.priceMinor / 100,
      validityDays: pkg.validityDays ?? undefined,
      description: pkg.description ?? "",
    });
  }

  function onEdit(values: PackageFields) {
    if (!editing) return;
    if (editServiceIds.length === 0) { setEditServiceError("Select at least one service"); return; }
    updatePackage.mutate(
      {
        id: editing.id,
        input: {
          name: values.name,
          priceMinor: Math.round(values.price * 100),
          validityDays: values.validityDays || undefined,
          description: values.description || undefined,
          items: editServiceIds.map((serviceId) => ({ serviceId })),
        },
      },
      { onSuccess: () => setEditing(null) },
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Curated experiences"
        title="Packages"
        description="Combine your services into unforgettable experiences."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Add Package
          </Button>
        }
      />
      <QueryState loading={query.isLoading} error={query.isError} retry={() => query.refetch()} />
      {query.data && (
        <div className="grid gap-5 lg:grid-cols-3">
          {query.data.map((item, i) => (
            <Card key={item.id} className="overflow-hidden">
              <div className={`relative p-6 ${CARD_BACKGROUNDS[i % CARD_BACKGROUNDS.length]}`}>
                <button
                  onClick={() => openEdit(item)}
                  title="Edit package"
                  className="absolute right-4 top-4 rounded-lg p-1.5 text-plumSoft hover:bg-white/60 hover:text-rosePrimary transition-colors"
                >
                  <Pencil size={15} />
                </button>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/70 text-rosePrimary">
                  <Gift size={20} />
                </span>
                <h3 className="font-editorial mt-5 text-2xl">{item.name}</h3>
                <p className="mt-2 text-sm text-plumMuted">{item.description}</p>
              </div>
              <div className="p-6">
                <div className="flex items-end justify-between">
                  <strong className="font-editorial text-3xl">
                    {formatCurrency((item.salePriceMinor ?? item.priceMinor) / 100)}
                  </strong>
                </div>
                {item.validityDays && (
                  <p className="mt-3 text-xs text-plumSoft">Valid for {item.validityDays} days</p>
                )}
                <div className="my-5 h-px bg-[#f1e8eb]" />
                <h4 className="mb-4 text-xs font-bold uppercase tracking-[.13em] text-plumSoft">
                  Included services
                </h4>
                <ul className="space-y-3">
                  {item.items.map((lineItem) => (
                    <li key={lineItem.id} className="flex items-center gap-2 text-sm">
                      <Check size={15} className="text-rosePrimary" />
                      {servicesById.get(lineItem.serviceId)?.name ?? "Service"}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add modal */}
      <Modal open={open} onClose={() => { setOpen(false); addForm.reset(); setSelectedServiceIds([]); setServiceError(""); }} title="Add package">
        <form onSubmit={addForm.handleSubmit(onAdd)} className="space-y-4">
          <label className="block text-sm">
            Package name <span className="text-red-500">*</span>
            <Input {...addForm.register("name")} className="mt-1" placeholder="e.g. Bridal Special" />
            {addForm.formState.errors.name && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.name.message}</p>}
          </label>
          <div>
            <span className="block text-sm">
              Included services <span className="text-red-500">*</span>
            </span>
            <div className="mt-2 max-h-40 space-y-2 overflow-y-auto rounded-xl border border-[#f1e8eb] p-3">
              {(servicesQuery.data ?? []).map((service) => (
                <label key={service.id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={selectedServiceIds.includes(service.id)} onChange={() => toggleService(service.id)} />
                  {service.name}
                </label>
              ))}
              {(servicesQuery.data ?? []).length === 0 && (
                <p className="text-xs text-plumSoft">Add a service first to include it in a package.</p>
              )}
            </div>
            {serviceError && <p className="mt-1 text-xs text-red-600">{serviceError}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Price (₹) <span className="text-red-500">*</span>
              <Input {...addForm.register("price")} type="number" min="0" className="mt-1" placeholder="0" />
              {addForm.formState.errors.price && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.price.message}</p>}
            </label>
            <label className="block text-sm">
              Validity (days)
              <Input {...addForm.register("validityDays")} type="number" min="1" className="mt-1" placeholder="e.g. 30" />
              {addForm.formState.errors.validityDays && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.validityDays.message}</p>}
            </label>
          </div>
          <label className="block text-sm">
            Description
            <textarea {...addForm.register("description")} rows={3} placeholder="Short description (optional)" className="mt-1 w-full rounded-xl border border-[#e8dce0] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-3 focus:ring-rosePrimary/10 resize-none" />
          </label>
          <Button type="submit" className="w-full" disabled={createPackage.isPending}>
            {createPackage.isPending ? "Saving…" : "Save package"}
          </Button>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit package">
        {editing && (
          <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4">
            <label className="block text-sm">
              Package name <span className="text-red-500">*</span>
              <Input {...editForm.register("name")} className="mt-1" />
              {editForm.formState.errors.name && <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.name.message}</p>}
            </label>
            <div>
              <span className="block text-sm">
                Included services <span className="text-red-500">*</span>
              </span>
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto rounded-xl border border-[#f1e8eb] p-3">
                {(servicesQuery.data ?? []).map((service) => (
                  <label key={service.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={editServiceIds.includes(service.id)} onChange={() => toggleEditService(service.id)} />
                    {service.name}
                  </label>
                ))}
              </div>
              {editServiceError && <p className="mt-1 text-xs text-red-600">{editServiceError}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                Price (₹) <span className="text-red-500">*</span>
                <Input {...editForm.register("price")} type="number" min="0" className="mt-1" />
                {editForm.formState.errors.price && <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.price.message}</p>}
              </label>
              <label className="block text-sm">
                Validity (days)
                <Input {...editForm.register("validityDays")} type="number" min="1" className="mt-1" />
                {editForm.formState.errors.validityDays && <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.validityDays.message}</p>}
              </label>
            </div>
            <label className="block text-sm">
              Description
              <textarea {...editForm.register("description")} rows={3} className="mt-1 w-full rounded-xl border border-[#e8dce0] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-3 focus:ring-rosePrimary/10 resize-none" />
            </label>
            <Button type="submit" className="w-full" disabled={updatePackage.isPending}>
              {updatePackage.isPending ? "Saving…" : "Save changes"}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}
