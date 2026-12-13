import { z } from "zod";

export const shippingSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[0-9+()\-.\s]+$/, "Phone can only contain digits, spaces and + ( ) - ."),
  country: z.string().trim().min(2, "Country is required").max(80),
  state: z.string().trim().min(1, "State is required").max(80),
  address: z.string().trim().min(5, "Enter your street address").max(200),
  zip: z
    .string()
    .trim()
    .min(3, "Enter a valid ZIP / postal code")
    .max(12)
    .regex(/^[A-Za-z0-9\- ]+$/, "Invalid ZIP / postal code"),
});
export type ShippingInput = z.infer<typeof shippingSchema>;

export const giftCardCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^CBAY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Enter a valid CBAY gift card code");

export const checkoutRequestSchema = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product"),
  quantity: z.number().int().min(1).max(10).default(1),
  shipping: shippingSchema,
  giftCardCode: z.preprocess((v) => (v === "" ? undefined : v), giftCardCodeSchema.optional()),
});
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;

export const giftCardValidateSchema = z.object({
  code: giftCardCodeSchema,
  productId: z.string().regex(/^[a-f\d]{24}$/i),
  quantity: z.number().int().min(1).max(10).default(1),
});

const moneyToCents = z.coerce
  .number()
  .min(0, "Must be 0 or more")
  .max(1_000_000)
  .transform((n) => Math.round(n * 100));

export const productInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  subtitle: z.string().trim().max(240).default(""),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens")
    .max(120)
    .optional(),
  condition: z.string().trim().max(60).default("Used"),
  conditionNote: z.string().trim().max(600).default(""),
  price: moneyToCents,
  shippingPrice: moneyToCents.default(0),
  images: z.array(z.string().trim().min(1).max(500)).max(12).default([]),
  categoryPath: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  sellerName: z.string().trim().min(1).max(60).default("cbay-seller"),
  sellerFeedbackCount: z.coerce.number().int().min(0).default(0),
  sellerPositivePercent: z.coerce.number().min(0).max(100).default(100),
  memberBadge: z.string().trim().max(40).default("Longtime"),
  watchers: z.coerce.number().int().min(0).default(0),
  viewedPerHour: z.coerce.number().int().min(0).default(0),
  shippingEstimate: z.string().trim().max(200).default("Estimated delivery time 2-4 business days."),
  shippingLocation: z.string().trim().max(120).default(""),
  shipsTo: z.string().trim().max(120).default("United States"),
  deliveryDays: z.coerce.number().int().min(0).max(60).default(5),
  paymentsInfo: z.string().trim().max(600).default(""),
  returnsInfo: z.string().trim().max(600).default(""),
  coverageInfo: z.string().trim().max(600).default(""),
  description: z.string().max(10_000).default(""),
  sellerNotes: z.string().trim().max(1000).default(""),
  specifics: z
    .array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(160) }))
    .max(40)
    .default([]),
  stock: z.coerce.number().int().min(0).max(100_000).default(1),
  available: z.boolean().default(true),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const giftCardCreateSchema = z.object({
  label: z.string().trim().max(120).optional(),
  amount: z.coerce.number().min(1).max(10_000),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  expiresAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : undefined))
    .refine((d) => !d || (!Number.isNaN(d.getTime()) && d.getTime() > Date.now()), "Expiry must be a future date"),
});

export const giftCardUpdateSchema = z.object({
  active: z.boolean().optional(),
  adjustBalance: z.coerce.number().min(0).max(10_000).optional(),
});

export const orderUpdateSchema = z.object({
  fulfillmentStatus: z.enum(["unfulfilled", "processing", "shipped", "delivered", "cancelled"]).optional(),
  trackingNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const refundSchema = z.object({
  amount: z.coerce.number().positive().optional(), // dollars; omit for full refund
  reason: z.enum(["requested_by_customer", "duplicate", "fraudulent"]).default("requested_by_customer"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(200),
});
