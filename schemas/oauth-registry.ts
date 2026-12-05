import { oidcScopes } from "@/utils/oauth";
import z from "@gorth-com/structure/cores/zod";

// OAuth scope-token syntax (RFC 6749); these are names, never grants.
export const oauthScopeNameSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[\x21\x23-\x5B\x5D-\x7E]+$/);
export const oauthScopePublicationSchema = z.object({
  baseRevision: z.number().int().positive(),
  scopes: z
    .array(oauthScopeNameSchema)
    .min(4)
    .max(512)
    .transform((values) => [...new Set(values)].sort())
    .refine(
      (values) => oidcScopes.every((scope) => values.includes(scope)),
      "Keep the standard OIDC scopes",
    ),
});
export type OAuthScopePublication = z.infer<typeof oauthScopePublicationSchema>;

export function oauthScopeFormSchema(scopes: readonly string[]) {
  return z.object({
    name: z.string().trim().pipe(oauthScopeNameSchema).refine(
      (name) => !scopes.includes(name),
      "This scope already exists.",
    ).refine(() => scopes.length < 512, "The registry supports at most 512 scopes."),
  });
}
