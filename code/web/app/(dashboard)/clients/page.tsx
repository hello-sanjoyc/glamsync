"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable, type Column } from "@/components/dashboard/DataTable";
import { QueryState } from "@/components/dashboard/QueryState";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useClients, useCreateClient } from "@/hooks/useClients";
import { useDebounce } from "@/hooks/useDebounce";
import type { Client } from "@/types/client";

const addClientSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phone: z
    .string()
    .refine((v) => v === "" || /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number")
    .optional(),
  email: z.string().email("Enter a valid email address").or(z.literal("")).optional(),
  notes: z.string().optional(),
});
type AddClientFields = z.infer<typeof addClientSchema>;

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const query = useClients(debouncedSearch || undefined);
  const createClient = useCreateClient();
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddClientFields>({ resolver: zodResolver(addClientSchema) });

  const rows = query.data ?? [];

  const columns: Column<Client>[] = [
    {
      key: "name",
      label: "Name",
      sortValue: (row) => row.fullName,
      render: (row) => (
        <Link href={`/clients/${row.id}`} className="flex items-center gap-2 hover:text-rosePrimary">
          <Avatar name={row.fullName} size="sm" />
          <strong>{row.fullName}</strong>
        </Link>
      ),
    },
    {
      key: "phone",
      label: "Phone",
      sortValue: (row) => row.normalizedPhone ?? "",
      render: (row) => row.normalizedPhone || "—",
    },
    {
      key: "email",
      label: "Email",
      sortValue: (row) => row.email ?? "",
      render: (row) => row.email || "—",
    },
    { key: "tags", label: "Tags", render: (row) => row.tags.join(", ") || "—" },
    {
      key: "status",
      label: "Status",
      sortValue: (row) => row.status,
      render: (row) => row.status,
    },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <Link href={`/clients/${row.id}`} className="font-semibold text-rosePrimary">
          View
        </Link>
      ),
    },
  ];

  function onSubmit(values: AddClientFields) {
    createClient.mutate(
      {
        fullName: values.fullName,
        phone: values.phone || undefined,
        email: values.email || undefined,
        notes: values.notes || undefined,
      },
      {
        onSuccess: () => {
          setOpen(false);
          reset();
        },
      },
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="People you delight"
        title="Clients"
        description="Build lasting relationships with every client."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Add Client
          </Button>
        }
      />
      <div className="relative mb-5 max-w-sm">
        <Search size={16} className="absolute left-3 top-3.5 text-plumSoft" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, phone or email"
          className="pl-9"
        />
      </div>
      <QueryState loading={query.isLoading} error={query.isError} retry={() => query.refetch()} />
      {!query.isLoading && !query.isError && (
        <DataTable columns={columns} rows={rows} getKey={(row) => row.id} />
      )}
      <Modal open={open} onClose={() => { setOpen(false); reset(); }} title="Add client">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <label className="block text-sm">
            Full name <span className="text-red-500">*</span>
            <Input {...register("fullName")} className="mt-1" placeholder="Riya Mehta" />
            {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
          </label>
          <label className="block text-sm">
            Phone
            <Input
              {...register("phone")}
              type="tel"
              className="mt-1"
              placeholder="10-digit mobile number"
              maxLength={10}
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </label>
          <label className="block text-sm">
            Email
            <Input {...register("email")} type="email" className="mt-1" placeholder="riya@example.com" />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </label>
          <label className="block text-sm">
            Notes
            <Input {...register("notes")} className="mt-1" placeholder="Any notes about this client" />
          </label>
          <Button type="submit" className="w-full" disabled={createClient.isPending}>
            {createClient.isPending ? "Saving…" : "Save client"}
          </Button>
        </form>
      </Modal>
    </>
  );
}
