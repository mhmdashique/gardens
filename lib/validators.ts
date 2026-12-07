import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  quantity: z.number().int().min(1).max(100),
  weightKg: z.number().positive().optional().nullable(),
});

export const checkoutSchema = z.object({
  customerName: z.string().min(2, "Full name is required").max(120),
  customerPhone: z
    .string()
    .min(10, "Enter a valid 10-digit phone number")
    .max(16),
  customerEmail: z.string().email("Enter a valid email").optional().or(z.literal("")),
  shippingStreet: z.string().min(5, "Street address is required").max(300),
  shippingLandmark: z.string().max(150).optional().or(z.literal("")),
  shippingCity: z.string().min(2, "City is required").max(100),
  shippingState: z.string().min(2, "State is required").max(100),
  shippingPincode: z
    .string()
    .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  paymentMethod: z.enum(["CASHFREE", "COD"]),
  shippingMethodId: z.string().optional().nullable(),
  couponCode: z.string().max(40).optional().or(z.literal("")),
  items: z.array(cartItemSchema).min(1, "Your cart is empty"),
  idempotencyKey: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().min(4, "Order ID is required").max(40),
  phone: z.string().min(10, "Phone number is required").max(16),
});

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  email: z.string().email("Valid email is required"),
  phone: z.string().max(16).optional().or(z.literal("")),
  subject: z.string().min(3, "Subject is required").max(150),
  message: z.string().min(10, "Message must be at least 10 characters").max(3000),
});

export const supportTicketSchema = z.object({
  customerName: z.string().min(2, "Name is required").max(100),
  customerPhone: z.string().min(10, "Valid phone number is required").max(16),
  customerEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
  orderNumber: z.string().max(40).optional().or(z.literal("")),
  category: z.enum([
    "Order issue",
    "Payment issue",
    "Delivery delay",
    "Damaged or dead plant",
    "Refund or return",
    "Plant care advice",
    "Website problem",
    "Other",
  ]),
  subject: z.string().min(4, "Subject is required").max(160),
  description: z.string().min(10, "Please describe your issue").max(4000),
});

export const adminLoginSchema = z.object({
  identifier: z.string().min(2, "Username or email is required"),
  password: z.string().min(6, "Password is required"),
});

export const productInputSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().min(2).max(220).optional(),
  sku: z.string().min(2).max(80),
  categoryId: z.string().min(1),
  shortDesc: z.string().max(400).optional().nullable(),
  description: z.string().optional().nullable(),
  regularPrice: z.number().positive(),
  salePrice: z.number().positive().optional().nullable(),
  pricingType: z.enum(["FIXED", "PER_UNIT", "PER_KG"]).default("FIXED"),
  pricePerKg: z.number().positive().optional().nullable(),
  weightGrams: z.number().int().positive().optional().nullable(),
  dimensions: z.string().max(100).optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED", "INACTIVE"]).default("DRAFT"),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  seoTitle: z.string().max(160).optional().nullable(),
  seoDescription: z.string().max(320).optional().nullable(),
});
