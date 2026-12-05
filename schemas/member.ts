import { z } from "@gorth-com/structure/cores/zod";
import { commerceApplications } from "@/utils/oauth";

export const memberRecipientQuery = z
  .object({
    application: z.enum(commerceApplications),
    organizationId: z.uuid(),
    teamId: z.uuid().optional(),
    capability: z.enum([
      "order",
      "catalog",
      "inventory",
      "finance",
      "fulfillment",
      "loyalty",
      "procurement",
    ]),
  })
  .strict();
export type MemberRecipientQuery = z.infer<typeof memberRecipientQuery>;
