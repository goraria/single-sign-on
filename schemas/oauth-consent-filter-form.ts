import { z } from "@gorth-com/structure/cores/zod";

export const oauthConsentFilterFormSchema = z.object({
  userId: z.union([z.literal(""), z.guid()]),
  clientId: z.string().max(256),
});
