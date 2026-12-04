import { z } from 'zod';

export const checkoutFormSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, 'Customer name is required')
    .max(150, 'Customer name must not exceed 150 characters'),
  customerEmail: z
    .string()
    .trim()
    .min(1, 'Customer email is required')
    .email('Please provide a valid email address')
    .max(255, 'Customer email must not exceed 255 characters'),
  customerPhone: z
    .string()
    .trim()
    .min(1, 'Customer phone is required')
    .max(40, 'Customer phone must not exceed 40 characters'),
  shippingAddress: z
    .string()
    .trim()
    .min(1, 'Shipping address is required')
    .max(500, 'Shipping address must not exceed 500 characters'),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
