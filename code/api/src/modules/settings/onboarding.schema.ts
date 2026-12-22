import { z } from 'zod';

export const onboardingStartSchema = z.object({
  businessName: z.string().min(2).max(150),
  ownerName: z.string().min(2).max(150).optional(),
  phone: z.string().max(32).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  countryId: z.string().uuid().optional(),
  postalCode: z.string().max(20).optional(),
});

export const onboardingBusinessSchema = z.object({
  businessType: z.string().max(50).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(32).optional(),
  description: z.string().max(2000).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  countryId: z.string().uuid().optional(),
  postalCode: z.string().max(20).optional(),
  timezone: z.string().max(64).optional(),
  currency: z.string().max(8).optional(),
});

export const onboardingServicesSchema = z.object({
  services: z
    .array(
      z.object({
        name: z.string().min(1).max(150),
        durationMinutes: z.number().int().positive(),
        priceMinor: z.number().int().nonnegative(),
      }),
    )
    .min(1),
});

export const onboardingAvailabilitySchema = z.object({
  workingHours: z
    .array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        startLocalTime: z.string().regex(/^\d{2}:\d{2}$/),
        endLocalTime: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .min(1),
});

export type OnboardingStartBody = z.infer<typeof onboardingStartSchema>;
export type OnboardingBusinessBody = z.infer<typeof onboardingBusinessSchema>;
export type OnboardingServicesBody = z.infer<typeof onboardingServicesSchema>;
export type OnboardingAvailabilityBody = z.infer<typeof onboardingAvailabilitySchema>;
