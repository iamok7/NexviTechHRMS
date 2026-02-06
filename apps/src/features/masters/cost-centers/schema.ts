import { z } from "zod"

export const Schema = z.object({
  code: z.string().min(1, "Code is required"),
  name: z.string().min(1, "Name is required"),
  status: z.enum(["active","inactive"]).default("active"),
  description: z.string().optional()
})

export type CostCenterSchema = z.infer<typeof Schema>