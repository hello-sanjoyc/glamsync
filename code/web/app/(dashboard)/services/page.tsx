"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, Clock3, Pencil, Plus, RotateCcw, Scissors, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { QueryState } from "@/components/dashboard/QueryState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import {
  useServices,
  useDeletedServices,
  useCreateService,
  useUpdateService,
  useUpdateServiceStatus,
  useDeleteService,
  useRestoreService,
} from "@/hooks/useServices";
import { formatCurrency } from "@/lib/format";
import type { Service } from "@/types/service";

const serviceSchema = z.object({
  name: z.string().min(1, "Service name is required"),
  durationMinutes: z.coerce
    .number({ error: "Enter duration in minutes" })
    .int()
    .positive("Duration must be at least 1 minute"),
  price: z.coerce
    .number({ error: "Enter a price" })
    .nonnegative("Price cannot be negative"),
  description: z.string().optional(),
});

// Number inputs hand back strings from the DOM, which z.coerce converts on
// submit — so the form's input and output types genuinely differ. useForm is
// given both: ServiceInput for register/reset, ServiceFields for the handler.
type ServiceInput = z.input<typeof serviceSchema>;
type ServiceFields = z.output<typeof serviceSchema>;

export default function ServicesPage() {
  const query = useServices();
  const deletedQuery = useDeletedServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const updateStatus = useUpdateServiceStatus();
  const deleteService = useDeleteService();
  const restoreService = useRestoreService();

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const [deletedOpen, setDeletedOpen] = useState(false);

  const addForm = useForm<ServiceInput, unknown, ServiceFields>({
    resolver: zodResolver(serviceSchema),
  });
  const editForm = useForm<ServiceInput, unknown, ServiceFields>({
    resolver: zodResolver(serviceSchema),
  });

  // Pre-populate edit form when a service is selected
  useEffect(() => {
    if (editing) {
      editForm.reset({
        name: editing.name,
        durationMinutes: editing.durationMinutes,
        price: editing.priceMinor / 100,
        description: editing.description ?? "",
      });
    }
  }, [editing, editForm]);

  function onAdd(values: ServiceFields) {
    createService.mutate(
      {
        name: values.name,
        durationMinutes: values.durationMinutes,
        priceMinor: Math.round(values.price * 100),
        description: values.description || undefined,
      },
      {
        onSuccess: () => {
          setAddOpen(false);
          addForm.reset();
        },
      },
    );
  }

  function onEdit(values: ServiceFields) {
    if (!editing) return;
    updateService.mutate(
      {
        id: editing.id,
        input: {
          name: values.name,
          durationMinutes: values.durationMinutes,
          priceMinor: Math.round(values.price * 100),
          description: values.description || undefined,
        },
      },
      { onSuccess: () => setEditing(null) },
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Your offerings"
        title="Services"
        description="Create a service menu clients will love."
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={16} />
            Add Service
          </Button>
        }
      />
      <QueryState loading={query.isLoading} error={query.isError} retry={() => query.refetch()} />
      {query.data && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((service) => (
            <Card key={service.id} className="p-6">
              <div className="flex items-start justify-between">
                <span className="rounded-xl bg-blush p-3 text-rosePrimary">
                  <Scissors size={20} />
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus.mutate({ id: service.id, isActive: !service.isActive })
                    }
                    title={service.isActive ? "Deactivate" : "Activate"}
                    className="cursor-pointer"
                  >
                    <StatusBadge status={service.isActive ? "Active" : "Inactive"} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(service)}
                    className="rounded-lg p-1.5 text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
                    aria-label={`Edit ${service.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(service)}
                    className="rounded-lg p-1.5 text-plumSoft hover:bg-blush hover:text-rosePrimary transition-colors"
                    aria-label={`Delete ${service.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <h3 className="font-editorial mt-6 text-2xl">{service.name}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-plumMuted">{service.description}</p>
              <div className="mt-5 flex items-center justify-between border-t border-[#f1e8eb] pt-4">
                <span className="flex items-center gap-1.5 text-xs text-plumMuted">
                  <Clock3 size={14} />
                  {service.durationMinutes} min
                </span>
                <strong className="text-roseDark">
                  {formatCurrency((service.salePriceMinor ?? service.priceMinor) / 100)}
                </strong>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Deleted services section */}
      {deletedQuery.data && deletedQuery.data.length > 0 && (
        <div className="mt-10">
          <button
            type="button"
            onClick={() => setDeletedOpen((v) => !v)}
            className="flex items-center gap-2 text-sm font-semibold text-plumMuted hover:text-rosePrimary transition-colors mb-4"
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${deletedOpen ? "rotate-0" : "-rotate-90"}`}
            />
            Deleted services ({deletedQuery.data.length})
          </button>
          {deletedOpen && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {deletedQuery.data.map((service) => (
                <div
                  key={service.id}
                  className="rounded-2xl border border-dashed border-[#e0d0d7] bg-[#fdf8fa] p-5 opacity-70"
                >
                  <div className="flex items-start justify-between">
                    <span className="rounded-xl bg-[#f1e8eb] p-2.5 text-plumSoft">
                      <Scissors size={18} />
                    </span>
                    <button
                      type="button"
                      onClick={() => restoreService.mutate(service.id)}
                      disabled={restoreService.isPending}
                      className="flex items-center gap-1.5 rounded-full border border-rosePrimary/30 px-3 py-1.5 text-xs font-semibold text-roseDark hover:bg-blush transition-colors"
                    >
                      <RotateCcw size={12} />
                      Restore
                    </button>
                  </div>
                  <h3 className="font-editorial mt-4 text-xl line-through text-plumMuted">{service.name}</h3>
                  <p className="mt-1 text-xs text-plumSoft">{service.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#f1e8eb] pt-3">
                    <span className="flex items-center gap-1 text-xs text-plumSoft">
                      <Clock3 size={13} />
                      {service.durationMinutes} min
                    </span>
                    <span className="text-sm text-plumMuted">
                      {formatCurrency((service.salePriceMinor ?? service.priceMinor) / 100)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete confirm modal */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete service">
        {deleting && (
          <div className="space-y-5">
            <p className="text-sm text-plumMuted">
              Are you sure you want to delete <strong className="text-roseDark">{deleting.name}</strong>?
              The service will be deactivated and hidden from bookings. You can reactivate it at any
              time from the services list.
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button
                variant="outline"
                className="flex-1 !border-red-400 !text-red-600 hover:!bg-red-50"
                disabled={deleteService.isPending}
                onClick={() =>
                  deleteService.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
                }
              >
                {deleteService.isPending ? "Deleting…" : "Delete service"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add modal */}
      <Modal open={addOpen} onClose={() => { setAddOpen(false); addForm.reset(); }} title="Add service">
        <form onSubmit={addForm.handleSubmit(onAdd)} className="space-y-4">
          <label className="block text-sm">
            Service name <span className="text-red-500">*</span>
            <Input {...addForm.register("name")} className="mt-1" placeholder="e.g. Bridal Makeup" />
            {addForm.formState.errors.name && (
              <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.name.message}</p>
            )}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Duration (minutes) <span className="text-red-500">*</span>
              <Input {...addForm.register("durationMinutes")} type="number" min="1" className="mt-1" placeholder="60" />
              {addForm.formState.errors.durationMinutes && (
                <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.durationMinutes.message}</p>
              )}
            </label>
            <label className="block text-sm">
              Price (₹) <span className="text-red-500">*</span>
              <Input {...addForm.register("price")} type="number" min="0" className="mt-1" placeholder="0" />
              {addForm.formState.errors.price && (
                <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.price.message}</p>
              )}
            </label>
          </div>
          <label className="block text-sm">
            Description
            <textarea {...addForm.register("description")} rows={3} placeholder="Short description (optional)" className="mt-1 w-full rounded-xl border border-[#e8dce0] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-3 focus:ring-rosePrimary/10 resize-none" />
          </label>
          <Button type="submit" className="w-full" disabled={createService.isPending}>
            {createService.isPending ? "Saving…" : "Save service"}
          </Button>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit service">
        {editing && (
          <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4">
            <label className="block text-sm">
              Service name <span className="text-red-500">*</span>
              <Input {...editForm.register("name")} className="mt-1" />
              {editForm.formState.errors.name && (
                <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.name.message}</p>
              )}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                Duration (minutes) <span className="text-red-500">*</span>
                <Input {...editForm.register("durationMinutes")} type="number" min="1" className="mt-1" />
                {editForm.formState.errors.durationMinutes && (
                  <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.durationMinutes.message}</p>
                )}
              </label>
              <label className="block text-sm">
                Price (₹) <span className="text-red-500">*</span>
                <Input {...editForm.register("price")} type="number" min="0" className="mt-1" />
                {editForm.formState.errors.price && (
                  <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.price.message}</p>
                )}
              </label>
            </div>
            <label className="block text-sm">
              Description
              <textarea {...editForm.register("description")} rows={3} className="mt-1 w-full rounded-xl border border-[#e8dce0] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#c4a8b8] focus:border-rosePrimary focus:ring-3 focus:ring-rosePrimary/10 resize-none" />
            </label>
            <Button type="submit" className="w-full" disabled={updateService.isPending}>
              {updateService.isPending ? "Saving…" : "Save changes"}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}
