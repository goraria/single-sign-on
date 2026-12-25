import { z } from "@gorth-com/structure/cores/zod";
export const eventSchema = z.object({
  title: z.string().trim().min(1, "Enter an event title."),
  date: z.date(),
});
