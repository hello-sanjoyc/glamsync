import { z } from "zod";

export const phoneSchema = z
  .string()
  .refine((v) => v === "" || /^\d{10}$/.test(v), {
    message: "Enter a valid 10-digit mobile number",
  })
  .optional();

export const requiredPhoneSchema = z
  .string()
  .refine((v) => /^\d{10}$/.test(v), {
    message: "Enter a valid 10-digit mobile number",
  });

/** Inline error message below a field */
export function fieldError(message: string | undefined) {
  if (!message) return null;
  return { error: message };
}
