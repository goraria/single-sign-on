import z from "@gorth-com/structure/cores/zod";

const rowId = z.uuid();
const order = z.array(rowId).min(1).max(500).refine(
  (ids) => new Set(ids).size === ids.length,
  "Application IDs must be unique",
);

export const platformApplicationChangeSchema = z.union([
  z.strictObject({ before: order, after: order }),
  z.strictObject({
    id: rowId,
    enabled: z.boolean().optional(),
    machineEnabled: z.boolean().optional(),
  }).refine(({ enabled, machineEnabled }) =>
    enabled !== undefined || machineEnabled !== undefined
  ),
]);

export const platformApplicationListSchema = z.object({
  items: z.array(z.object({
    id: rowId,
    clientId: z.string().min(1).max(255),
    application: z.string().min(1).max(64).nullable(),
    enabled: z.boolean(),
    machineEnabled: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
  })).max(500),
});

export const platformApplicationSyncSchema = z.strictObject({ sync: z.literal(true) });

export const platformBindingsSchema = z.strictObject({
  bindings: z.array(z.strictObject({
    clientId: z.string().min(1).max(255),
    application: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/).nullable(),
    machineEnabled: z.boolean(),
  })).max(500),
});
