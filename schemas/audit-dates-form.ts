import { z } from "@gorth-com/structure/cores/zod";

const auditDateRangeSchema = z
  .object({ from: z.date().optional(), to: z.date().optional() })
  .refine(({ from, to }) => !from || !to || from <= to, {
    message: "To must be on or after From.",
  });

export const auditDatesFormSchema = z.object({
  range: auditDateRangeSchema.optional(),
});

export type AuditDateRange = z.infer<typeof auditDateRangeSchema>;
export type AuditDatesFormValues = z.infer<typeof auditDatesFormSchema>;
