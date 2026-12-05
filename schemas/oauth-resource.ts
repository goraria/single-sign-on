import z from "@gorth-com/structure/cores/zod";
import { oauthScopeSchema } from "@/schemas/database";
import { isSafeOAuthHttpUrl } from "@/utils/formatter";
import { oauthDirectoryKeyPattern } from "@/utils/oauth";

export const oauthServiceKeySchema = z.string().trim().regex(oauthDirectoryKeyPattern);

export const adminOAuthResourcePayloadSchema = z.object({
  application: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z][a-z0-9-]*$/)
    .nullable()
    .optional(),
  environment: z.enum(["local", "production"]).optional(),
  serviceKey: oauthServiceKeySchema.nullable().optional(),
  description: z.string().trim().transform((value) => value || null).nullable().optional(),
  identifier: z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine((value) => {
      try {
        return isSafeOAuthHttpUrl(new URL(value));
      } catch {
        return false;
      }
    }, "Use HTTPS or a loopback development URL without credentials, fragments or wildcards"),
  name: z.string().trim().min(1).max(255),
  accessTokenTtl: z.number().int().positive().max(2147483647).nullable(),
  refreshTokenTtl: z.number().int().positive().max(2147483647).nullable(),
  signingAlgorithm: z
    .enum(["RS256", "PS256", "ES256", "ES512", "EdDSA"])
    .nullable(),
  signingKeyId: z.string().trim().min(1).max(255).nullable(),
  allowedScopes: z.array(oauthScopeSchema).max(256).nullable(),
  dpopBoundAccessTokensRequired: z.boolean(),
  disabled: z.boolean(),
});

export type AdminOAuthResourcePayload = z.infer<typeof adminOAuthResourcePayloadSchema>;
