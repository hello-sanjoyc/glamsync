"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { login, register as registerAccount } from "@/lib/auth";
import { ApiRequestError } from "@/lib/api-client";
import { apiEndpointUrl } from "@/lib/app-config";

const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(6, "Use at least 6 characters"),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.email("Enter a valid email address"),
  phone: z
    .string()
    .refine((v) => v === "" || /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("")),
  password: z.string().min(6, "Use at least 6 characters"),
});

type LoginFields = z.infer<typeof loginSchema>;
type RegisterFields = z.infer<typeof registerSchema>;
type Fields = LoginFields & Partial<RegisterFields>;

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853" />
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05" />
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = mode === "login" ? loginSchema : registerSchema;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Fields>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: Fields) => {
    setSubmitting(true);
    setFormError(null);
    try {
      let redirectTo: string;
      if (mode === "login") {
        redirectTo = await login(values.email, values.password);
      } else {
        redirectTo = await registerAccount({
          fullName: values.fullName ?? "",
          email: values.email,
          phone: values.phone || undefined,
          password: values.password,
        });
      }
      router.replace(redirectTo);
    } catch (error) {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const googleUrl = apiEndpointUrl("/auth/google");

  return (
    <div className="mesh-bg flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-white bg-white/90 p-7 shadow-[0_25px_70px_rgba(101,45,65,.12)] backdrop-blur-xl sm:p-9">
        <h1 className="font-editorial text-4xl">
          {mode === "login" ? "Sign in" : "Create your account"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-plumMuted">
          {mode === "login"
            ? "Sign in to your beautiful business workspace."
            : "Join thousands of makeup artists managing their studio with GlamSync."}
        </p>

        {/* Google OAuth — Fastify owns the entire flow; browser just navigates here */}
        <div className="mt-8">
          <a
            href={googleUrl}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#e2d9e0] bg-white px-4 py-3 text-sm font-semibold text-charcoal shadow-sm transition hover:bg-blush"
          >
            <GoogleIcon />
            {mode === "login" ? "Continue with Google" : "Sign up with Google"}
          </a>
        </div>

        <div className="relative my-7 flex items-center gap-3">
          <span className="h-px flex-1 bg-[#e2d9e0]" />
          <span className="text-xs font-semibold text-plumSoft">or continue with email</span>
          <span className="h-px flex-1 bg-[#e2d9e0]" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-5">
            {mode === "register" && (
              <label className="block text-sm">
                Full name
                <Input
                  {...register("fullName")}
                  className="mt-2"
                  placeholder="Riya Mehta"
                  autoComplete="name"
                />
                {errors.fullName && (
                  <span className="mt-1 block text-xs text-red-600">{errors.fullName.message}</span>
                )}
              </label>
            )}

            <label className="block text-sm">
              Email address
              <Input
                {...register("email")}
                type="email"
                className="mt-2"
                placeholder="you@studio.com"
                autoComplete="email"
              />
              {errors.email && (
                <span className="mt-1 block text-xs text-red-600">{errors.email.message}</span>
              )}
            </label>

            {mode === "register" && (
              <label className="block text-sm">
                Phone number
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
            )}

            <label className="block text-sm">
              Password
              <Input
                {...register("password")}
                type="password"
                className="mt-2"
                placeholder="At least 6 characters"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              {errors.password && (
                <span className="mt-1 block text-xs text-red-600">{errors.password.message}</span>
              )}
            </label>

            {mode === "login" && (
              <div className="text-right">
                <Link href="/forgot-password" className="text-sm font-semibold text-rosePrimary hover:underline">
                  Forgot password?
                </Link>
              </div>
            )}

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              <ArrowRight size={16} />
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-plumMuted">
          {mode === "login" ? "New to GlamSync?" : "Already have an account?"}{" "}
          <Link
            href={mode === "login" ? "/register" : "/login"}
            className="font-semibold text-rosePrimary hover:underline"
          >
            {mode === "login" ? "Start free trial" : "Sign in"}
          </Link>
        </p>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-plumSoft">
          <LockKeyhole size={12} /> Your data is encrypted and private to your studio.
        </p>
      </div>
    </div>
  );
}
