import { z } from "@gorth-com/structure/cores/zod";
import { oauthDirectoryKeyPattern } from "@/utils/oauth";

const optionalUrl = z.union([z.literal(""), z.url()]);
const urlRows = z
  .array(z.string())
  .refine(
    (rows) => rows.every((row) => optionalUrl.safeParse(row).success),
    "Enter a valid URL in each row.",
  );
export const oauthClientFormSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  name: z.string().trim().min(1, "Enter a name."),
  commerceApplication: z.string().trim().regex(oauthDirectoryKeyPattern).nullish(),
  environment: z.enum(["local", "production"]),
  description: z.string(),
  homepageUrl: optionalUrl,
  icon: optionalUrl,
  backchannelLogoutUri: optionalUrl,
  redirectUris: urlRows,
  postLogoutRedirectUris: urlRows,
  scopes: z.array(z.string()),
  clientCredentialsScopes: z.array(z.string()),
  grantTypes: z.array(z.string()),
  responseTypes: z.array(z.string()),
  public: z.boolean(),
  requirePKCE: z.boolean(),
  tokenEndpointAuthMethod: z.string(),
  skipConsent: z.boolean(),
  disabled: z.boolean(),
});
