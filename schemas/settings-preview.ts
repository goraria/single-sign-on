import { z } from "@gorth-com/structure/cores/zod";

export const profilePreviewFormSchema = z.object({
  username: z.string().trim().min(1),
  email: z.email(),
  bio: z.string(),
  urls: z.array(z.union([z.literal(""), z.url()])),
});

export const appearanceFormSchema = z.object({
  theme: z.string().refine((value) => ["light", "dark"].includes(value)),
  font: z
    .string()
    .refine((value) => ["inter", "manrope", "system"].includes(value)),
});

export const notificationPreviewFormSchema = z.object({
  type: z
    .string()
    .refine((value) => ["all", "mentions", "none"].includes(value)),
  communication: z.boolean(),
  marketing: z.boolean(),
  social: z.boolean(),
  mobile: z.boolean(),
});

export const displayFormSchema = z.object({ selected: z.array(z.string()) });

export const accountPreviewFormSchema = z.object({
  name: z.string().trim().min(1),
  birthDate: z.union([z.literal(""), z.iso.date()]),
  language: z.string(),
});
