import { z } from "@gorth-com/structure/cores/zod";

import { userRoleSchema } from "@/schemas/user";

const userFormSchema = (editing: boolean) =>
  z.object({
    firstName: z.string().trim().min(1),
    lastName: z.string().trim().min(1),
    username: z.string().trim().min(1),
    name: z.string().trim(),
    email: z.email(),
    image: z.union([z.literal(""), z.url()]),
    role: userRoleSchema,
    emailVerified: z.boolean(),
    banned: z.boolean(),
    banExpires: z
      .string()
      .refine(
        (value) => !value || Number.isFinite(new Date(value).getTime()),
        "Enter a valid date.",
      ),
    banReason: z.string(),
    password: z
      .string()
      .refine(
        (value) => (editing && !value) || value.length >= 8,
        "Use at least eight characters.",
      ),
  });

export const userCreateFormSchema = userFormSchema(false);
export const userEditFormSchema = userFormSchema(true);
