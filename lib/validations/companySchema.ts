import { z } from "zod";

export const companySchema = z.object({
  companyId: z
    .string()
    .trim()
    .min(3, "Company ID is required")
    .max(20, "Company ID is too long")
    .regex(
      /^[A-Za-z0-9]+$/,
      "Company ID can contain only letters and numbers"
    )
    .transform((value) => value.toUpperCase()),

  companyName: z
    .string()
    .trim()
    .min(2, "Company name is required"),

  ownerName: z
    .string()
    .trim()
    .min(2, "Owner name is required"),

  email: z
    .string()
    .trim()
    .email("Invalid email address"),

  phone: z
    .string()
    .trim()
    .min(10, "Phone number is required"),

  address: z
    .string()
    .trim()
    .min(5, "Address is required"),

  website: z
    .string()
    .trim()
    .optional()
    .or(z.literal("")),

  gstNumber: z
    .string()
    .trim()
    .optional()
    .or(z.literal("")),

  plan: z.enum([
    "Free",
    "Basic",
    "Premium",
  ]),

  maxEmployees: z
  .number()
  .min(
    1,
    "Maximum employees must be at least 1"
  ),
});

export type CompanyFormInput =
  z.input<typeof companySchema>;

export type CompanyFormData =
  z.output<typeof companySchema>;