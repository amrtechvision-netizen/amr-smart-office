import { z } from "zod";

export const employeeSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "First Name is required"),

    lastName: z
      .string()
      .min(1, "Last Name is required"),

    email: z
      .string()
      .email("Enter a valid email address"),

    password: z
      .string()
      .optional(),

    confirmPassword: z
      .string()
      .optional(),

    phone: z
      .string()
      .min(1, "Phone is required"),

    uan: z
      .string()
      .optional()
      .refine(
        (value) =>
          !value || /^\d{12}$/.test(value),
        "UAN Number must be exactly 12 digits"
      ),

    gender: z
      .string()
      .min(1, "Gender is required"),

    dob: z
      .string()
      .min(1, "Date of Birth is required"),

    department: z
      .string()
      .min(1, "Department is required"),

    designation: z
      .string()
      .min(1, "Designation is required"),

    joiningDate: z
      .string()
      .min(1, "Joining Date is required"),

    employmentType: z
      .string()
      .min(1, "Employment Type is required"),

    address: z
      .string()
      .min(1, "Address is required"),

    status: z
      .enum(["Active", "Inactive"])
      .default("Active"),

    reports: z
      .boolean()
      .default(false),
  })
  .refine(
    (data) => {
      if (!data.password && !data.confirmPassword) {
        return true;
      }

      return data.password === data.confirmPassword;
    },
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export type EmployeeFormData =
  z.infer<typeof employeeSchema>;