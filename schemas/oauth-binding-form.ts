import { z } from "@gorth-com/structure/cores/zod";

export const commerceBindingFormSchema = z.object({
  access: z.enum(["off", "on"]),
});
