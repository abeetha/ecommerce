import { z } from 'zod';

const SKU_PATTERN = /^[A-Za-z0-9._-]+$/;
const PRICE_DECIMAL_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export const productFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required')
    .max(64, 'SKU must not exceed 64 characters')
    .regex(
      SKU_PATTERN,
      'SKU may only contain letters, numbers, hyphens, underscores, and dots',
    ),
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required')
    .max(200, 'Product name must not exceed 200 characters'),
  description: z
    .string()
    .max(2000, 'Description must not exceed 2000 characters'),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine(
      (val) => PRICE_DECIMAL_PATTERN.test(val) && Number(val) >= 0.01,
      'Price must be at least 0.01 with up to 2 decimal places',
    ),
  stockQuantity: z
    .string()
    .trim()
    .min(1, 'Stock quantity is required')
    .refine(
      (val) => /^\d+$/.test(val) && Number.isSafeInteger(Number(val)),
      'Stock quantity must be a non-negative whole number',
    ),
  active: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
