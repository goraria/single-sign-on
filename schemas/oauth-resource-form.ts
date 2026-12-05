import { z } from "@gorth-com/structure/cores/zod";
import { oauthDirectoryKeyPattern, oauthSigningAlgorithms } from "@/utils/oauth";

const optionalDuration = z
  .string()
  .refine(
    (value) =>
      !value.trim() ||
      (Number.isSafeInteger(Number(value)) && Number(value) > 0),
    "Enter a positive whole number.",
  );
export const oauthResourceFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  identifier: z.url(),
  application: z.string(),
  serviceKey: z.union([z.literal(""), z.string().trim().regex(oauthDirectoryKeyPattern)]),
  description: z.string(),
  environment: z.enum(["local", "production"]),
  accessTokenTtl: optionalDuration,
  refreshTokenTtl: optionalDuration,
  signingAlgorithm: z.union([z.literal(""), z.enum(oauthSigningAlgorithms)]),
  signingKeyId: z.string(),
  allowedScopes: z.array(z.string()),
  restrictScopes: z.boolean(),
  dpopBoundAccessTokensRequired: z.boolean(),
  disabled: z.boolean(),
});
