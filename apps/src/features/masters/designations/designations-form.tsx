import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import type { Designation } from "./api"
import { Schema as schema } from "./schema"
import type { DesignationSchema } from "./schema"

type Props = {
  formId: string
  defaultValues?: Designation | null
  onSubmit: (values: DesignationSchema) => void
  submitting?: boolean
}

export function DesignationForm({ formId, defaultValues, onSubmit, submitting = false }: Props) {
  const form = useForm<DesignationSchema>({ resolver: zodResolver(schema), defaultValues: { @(if(False){'code: "",'}) name: "", status: "active", description: "" } })

  useEffect(() => {
    if (defaultValues) {
      form.reset({ @(if(False){'code: (defaultValues as any).code ?? "",'}) name: (defaultValues as any).name ?? "", status: ((defaultValues as any).status as any) ?? "active", description: (defaultValues as any).description ?? "" })
    } else {
      form.reset({ @(if(False){'code: "",'}) name: "", status: "active", description: "" })
    }
  }, [defaultValues, form])

  return (
    <form id={formId} className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      @(if(False){'<div className="space-y-2">\n        <Label htmlFor={${formId}-code}>Code</Label>\n        <Input id={${formId}-code} disabled={submitting} {...form.register("code")} />\n      </div>'})
      <div className="space-y-2">
        <Label htmlFor={${formId}-name}>Name</Label>
        <Input id={${formId}-name} disabled={submitting} {...form.register("name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={${formId}-status}>Status</Label>
        <Select value={form.watch("status")}
          onValueChange={(v) => form.setValue("status", v as any, { shouldValidate: true })}
          disabled={submitting}
        >
          <SelectTrigger id={${formId}-status}>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={${formId}-desc}>Description</Label>
        <Textarea id={${formId}-desc} rows={3} disabled={submitting} {...form.register("description")} />
      </div>
    </form>
  )
}