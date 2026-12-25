import { z } from "@gorth-com/structure/cores/zod";
import { categories, statuses } from "@/features/admin/products/data/data";
export const productImageTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxProductImageSize = 5 * 1024 * 1024;
export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a product name.")
    .max(100, "Use 100 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(1, "Enter a product description.")
    .max(2000, "Use 2,000 characters or fewer."),
  images: z
    .array(
      z.custom<File>(
        (value) => typeof File !== "undefined" && value instanceof File,
      ),
    )
    .max(5, "Select up to 5 images.")
    .refine(
      (files) => files.every((file) => productImageTypes.includes(file.type)),
      "Use JPG, PNG, or WebP images.",
    )
    .refine(
      (files) =>
        files.every(
          (file) => file.size > 0 && file.size <= maxProductImageSize,
        ),
      "Each image must be non-empty and no larger than 5 MB.",
    ),
  sku: z
    .string()
    .trim()
    .min(1, "Enter a SKU.")
    .max(40, "Use 40 characters or fewer.")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Use letters, numbers, hyphens, or underscores.",
    ),
  category: z.enum(categories),
  status: z.enum(statuses),
  price: z
    .string()
    .min(1, "Enter a price.")
    .regex(
      /^\d+(\.\d{1,2})?$/,
      "Enter a non-negative price with up to two decimal places.",
    )
    .refine(
      (value) => Number(value) <= 1_000_000,
      "Price must not exceed $1,000,000.",
    ),
  stock: z
    .string()
    .min(1, "Enter a stock quantity.")
    .regex(/^\d+$/, "Enter a non-negative whole number.")
    .refine(
      (value) => Number(value) <= 1_000_000,
      "Stock must not exceed 1,000,000.",
    ),
});

export const productEditSchema = productSchema.extend({
  description: z.string(),
});
