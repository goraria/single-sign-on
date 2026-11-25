import z from "@gorth-com/structure/cores/zod";

export const oauthClientRedirectPurposeSchema = z.enum([
  "origin",
  "post_logout",
]);

export const oauthClientRedirectPolicySchema = z.object({
  url: z.string().trim().min(1),
  purpose: oauthClientRedirectPurposeSchema,
});

export type OAuthClientRedirectPurpose = z.infer<
  typeof oauthClientRedirectPurposeSchema
>;
export type OAuthClientRedirectPolicy = z.infer<
  typeof oauthClientRedirectPolicySchema
>;

export const oauthClientMetadataSchema = z
  .object({
    description: z.string().nullable().optional(),
  })
  .catchall(z.unknown());
