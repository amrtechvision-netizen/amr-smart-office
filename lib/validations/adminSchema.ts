import { z } from "zod";

export const adminSchema = z.object({
  name: z.string().min(3),

  email: z.email(),

  phone: z.string().min(10),

  password: z.string().min(6),
});

export type AdminFormData =
  z.infer<typeof adminSchema>;