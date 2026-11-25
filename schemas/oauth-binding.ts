import { oauthBinding } from "@/database/schema"
import { validate } from "@gorth-com/structure/cores/uuid"
import z from "@gorth-com/structure/cores/zod"
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-orm/zod"

const bindingIdSchema = z.string().refine(validate, "Invalid UUID")

export const oauthBindingParamsSchema = z.object({
  id: bindingIdSchema,
  resourceId: bindingIdSchema,
})

export const oauthBindingSelectSchema = createSelectSchema(oauthBinding)
export const oauthBindingInsertSchema = createInsertSchema(oauthBinding)
export const oauthBindingUpdateSchema = createUpdateSchema(oauthBinding)

export type OAuthBindingData = z.infer<typeof oauthBindingSelectSchema>
