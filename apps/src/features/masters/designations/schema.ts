import { z } from "zod"

export const Schema = z.object({
  name: z.string().min(1, "Name is required"),
  status: z.enum(["active","inactive"]).default("active"),
  description: z.string().optional()
})

export type DesignationSchema = z.infer<typeof Schema>