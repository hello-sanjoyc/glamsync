"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { PageHeader } from "@/components/dashboard/PageHeader";
import {
    apiClient,
    setStoredBusinessId,
} from "@/lib/api-client";
import { useAuthStore } from "@/lib/auth";
import { endpoints } from "@/lib/endpoints";

interface Country {
    id: string;
    name: string;
    isoCode: string;
    dialCode: string | null;
}

interface IndiaState {
    id: string;
    name: string;
    countryId: string;
}

interface OnboardingStatus {
    businessId: string;
    businessName: string;
    onboardingCompletedAt: string | null;
    steps: { business: boolean };
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    countryId: string | null;
}

const schema = z.object({
    ownerName: z.string().min(2, "Enter the business owner's full name"),
    businessName: z.string().min(2, "Enter your studio or business name"),
    phone: z
        .string()
        .refine((v) => v === "" || /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number")
        .optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    countryId: z.string().optional(),
    state: z.string().optional(),
    pinCode: z.string().optional(),
});

type Fields = z.infer<typeof schema>;

const INDIA_ISO = "IN";

interface Props {
    editMode?: boolean;
}

export function OnboardingForm({ editMode = false }: Props) {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const [countries, setCountries] = useState<Country[]>([]);
    const [indiaStates, setIndiaStates] = useState<IndiaState[]>([]);
    const [selectedIso, setSelectedIso] = useState<string>("");
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(editMode);
    const [nameIsLocked, setNameIsLocked] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors },
    } = useForm<Fields>({ resolver: zodResolver(schema) });

    const countryId = watch("countryId");
    const stateValue = watch("state");

    // Load countries once
    useEffect(() => {
        apiClient
            .get<Country[]>(endpoints.locations.countries)
            .then(setCountries)
            .catch(() => {});
    }, []);

    // Load India states when country changes
    useEffect(() => {
        const country = countries.find((c) => c.id === countryId);
        setSelectedIso(country?.isoCode ?? "");
        if (country?.isoCode === INDIA_ISO && countryId) {
            apiClient
                .get<IndiaState[]>(endpoints.locations.states(countryId))
                .then(setIndiaStates)
                .catch(() => setIndiaStates([]));
        } else {
            setIndiaStates([]);
        }
    }, [countryId, countries]);

    // Pre-populate in edit mode
    useEffect(() => {
        if (!editMode) return;
        apiClient
            .get<OnboardingStatus>(endpoints.onboarding.status)
            .then((s) => {
                reset({
                    ownerName: user?.fullName ?? "",
                    businessName: s.businessName ?? "",
                    phone: s.phone ?? "",
                    address: s.address ?? "",
                    city: s.city ?? "",
                    countryId: s.countryId ?? "",
                    state: s.state ?? "",
                    pinCode: s.postalCode ?? "",
                });
                if (s.businessName) setNameIsLocked(true);
            })
            .catch(() => {
                // New user — no business yet; pre-fill owner name from auth store
                reset({ ownerName: user?.fullName ?? "" });
            })
            .finally(() => setLoading(false));
    }, [editMode, reset, user?.fullName]);

    const onSubmit = async (values: Fields) => {
        setSubmitting(true);
        try {
            if (!nameIsLocked) {
                // Single call: create business + save all details in one transaction
                const started = await apiClient.post<{
                    businessId: string;
                    slug: string;
                }>(endpoints.onboarding.start, {
                    ownerName: values.ownerName,
                    businessName: values.businessName,
                    phone: values.phone || undefined,
                    address: values.address || undefined,
                    city: values.city || undefined,
                    state: values.state || undefined,
                    countryId: values.countryId || undefined,
                    postalCode: values.pinCode || undefined,
                });
                setStoredBusinessId(started.businessId);
                setNameIsLocked(true);
                useAuthStore.getState().setBusiness({
                    businessId: started.businessId,
                    businessName: values.businessName,
                    businessSlug: started.slug,
                    role: "owner",
                });
            } else {
                // Existing business — update address details only via PATCH
                const patch: Record<string, string> = {};
                if (values.phone) patch.phone = values.phone;
                if (values.address) patch.address = values.address;
                if (values.city) patch.city = values.city;
                if (values.state) patch.state = values.state;
                if (values.pinCode) patch.postalCode = values.pinCode;
                if (values.countryId) patch.countryId = values.countryId;
                await apiClient.patch(endpoints.onboarding.business, patch);
            }

            if (editMode) {
                router.refresh();
            } else {
                router.replace("/dashboard");
            }
        } catch {
            // interceptor already showed the error toast
        } finally {
            setSubmitting(false);
        }
    };

    const isIndia = selectedIso === INDIA_ISO;

    if (loading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-rosePrimary border-t-transparent" />
            </div>
        );
    }

    const form = (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Owner name + Studio name */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                    Business owner name
                    <Input
                        {...register("ownerName")}
                        className="mt-2"
                        placeholder="Riya Mehta"
                        autoComplete="name"
                    />
                    {errors.ownerName && (
                        <span className="mt-1 block text-xs text-red-600">
                            {errors.ownerName.message}
                        </span>
                    )}
                </label>
                <label className="block text-sm">
                    Studio / business name
                    <Input
                        {...register("businessName")}
                        className="mt-2"
                        placeholder="Riya's Beauty Studio"
                        autoComplete="organization"
                        readOnly={nameIsLocked}
                    />
                    {errors.businessName && (
                        <span className="mt-1 block text-xs text-red-600">
                            {errors.businessName.message}
                        </span>
                    )}
                    {nameIsLocked && (
                        <span className="mt-1 block text-xs text-plumSoft">
                            To rename your studio, contact support.
                        </span>
                    )}
                </label>
            </div>

            {/* Email + Phone */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                    Email address
                    <Input
                        value={user?.email ?? ""}
                        type="email"
                        className="mt-2 cursor-not-allowed opacity-60"
                        readOnly
                        autoComplete="email"
                    />
                    <span className="mt-1 block text-xs text-plumSoft">
                        Login email — cannot be changed here.
                    </span>
                </label>
                <label className="block text-sm">
                    Business phone{" "}
                    <span className="font-normal text-plumSoft">(optional)</span>
                    <Input
                        {...register("phone")}
                        type="tel"
                        className="mt-2"
                        placeholder="10-digit mobile number"
                        autoComplete="tel"
                        maxLength={10}
                    />
                    {errors.phone && (
                        <span className="mt-1 block text-xs text-red-600">{errors.phone.message}</span>
                    )}
                </label>
            </div>

            {/* Street address */}
            <label className="block text-sm">
                Street address
                <Input
                    {...register("address")}
                    className="mt-2"
                    placeholder="12, MG Road, Koramangala"
                    autoComplete="street-address"
                />
            </label>

            {/* City + PIN */}
            <div className="grid grid-cols-2 gap-4">
                <label className="block text-sm">
                    City
                    <Input
                        {...register("city")}
                        className="mt-2"
                        placeholder="Bengaluru"
                        autoComplete="address-level2"
                    />
                </label>
                <label className="block text-sm">
                    Postal code
                    <Input
                        {...register("pinCode")}
                        className="mt-2"
                        placeholder="560034"
                        autoComplete="postal-code"
                    />
                </label>
            </div>

            {/* Country */}
            <label className="block text-sm">
                Country
                <SearchableSelect
                    search
                    className="mt-2"
                    placeholder="Select country…"
                    value={countryId ?? ""}
                    onChange={(v) => {
                        setValue("countryId", v, { shouldValidate: true });
                        setValue("state", "");
                    }}
                    options={countries.map((c) => ({
                        value: c.id,
                        label: c.name,
                    }))}
                />
            </label>

            {/* State — dropdown for India, free text for others */}
            <label className="block text-sm">
                State / region
                {isIndia ? (
                    <SearchableSelect
                        search
                        className="mt-2"
                        placeholder="Select state…"
                        value={stateValue ?? ""}
                        onChange={(v) =>
                            setValue("state", v, { shouldValidate: true })
                        }
                        options={indiaStates
                            .filter((s, i, arr) => arr.findIndex((x) => x.name === s.name) === i)
                            .map((s) => ({
                                value: s.name,
                                label: s.name,
                                key: s.id,
                            }))}
                    />
                ) : (
                    <Input
                        {...register("state")}
                        className="mt-2"
                        placeholder="e.g. California"
                        autoComplete="address-level1"
                    />
                )}
            </label>

            <Button
                type="submit"
                disabled={submitting}
                className={editMode ? "" : "w-full"}
            >
                {submitting
                    ? editMode
                        ? "Saving…"
                        : "Setting up…"
                    : editMode
                      ? "Save changes"
                      : "Save & go to dashboard"}
                {editMode ? <Save size={16} /> : <ArrowRight size={16} />}
            </Button>
        </form>
    );

    if (editMode) {
        return <div>{form}</div>;
    }

    return (
        <div className="mesh-bg flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-16">
            <div className="w-full max-w-lg rounded-3xl border border-white bg-white/90 p-7 shadow-[0_25px_70px_rgba(101,45,65,.12)] backdrop-blur-xl sm:p-9">
                <span className="block text-xs font-bold uppercase tracking-[.2em] text-rosePrimary">
                    Almost there
                </span>
                <h1 className="font-editorial mt-3 text-4xl">
                    Set up your studio
                </h1>
                <p className="mt-3 text-sm leading-6 text-plumMuted">
                    Tell us about your business so we can personalise your
                    workspace.
                </p>
                <div className="mt-8">{form}</div>
            </div>
        </div>
    );
}
