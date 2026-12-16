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
  })
  .refine(
    (data) => {
      // Password dono empty hain = Edit mode, allowed
      if (!data.password && !data.confirmPassword) {
        return true;
      }

      // Password diya hai to confirm password bhi match hona chahiye
      return data.password === data.confirmPassword;
    },
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export type EmployeeFormData =
  z.infer<typeof employeeSchema>;