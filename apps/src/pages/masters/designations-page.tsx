import { useMemo, useState } from "react"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/data/data-table"
import { FormDialog } from "@/components/data/form-dialog"

import { useAuth } from "@/features/auth/auth-provider"
import { DesignationForm } from "@/features/masters/designations/designations-form"
import { designationsColumns } from "@/features/masters/designations/columns"
import type { Designation, DesignationInput } from "@/features/masters/designations/hooks"
import { useDesignations, useCreateDesignation, useDeleteDesignation, useUpdateDesignation } from "@/features/masters/designations/hooks"

export function DesignationsPage() {
  const { role } = useAuth()
  const canManage = role === "hr" || role === "admin"

  const { data = [], isLoading } = useDesignations()
  const createMutation = useCreateDesignation()
  const updateMutation = useUpdateDesignation()
  const deleteMutation = useDeleteDesignation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Designation | null>(null)
  const [toDelete, setToDelete] = useState<Designation | null>(null)

  const openCreate = () => { setEditing(null); setDialogOpen(true) }
  const openEdit = (row: Designation) => { setEditing(row); setDialogOpen(true) }
  const closeDialog = () => { setDialogOpen(false); setEditing(null) }

  const submitItem = async (values: DesignationInput, id?: string) => {
    try {
      if (id) await updateMutation.mutateAsync({ id, input: values })
      else await createMutation.mutateAsync(values)
      closeDialog()
    } catch (e) { console.error('Failed to save', e); window.alert('Unable to save. Check console for details.') }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    try { await deleteMutation.mutateAsync(toDelete.id); setToDelete(null) }
    catch (e) { console.error('Failed to delete', e); window.alert('Unable to delete. Check console for details.') }
  }

  const columns = useMemo(() => designationsColumns({ canManage, onEdit: openEdit, onDelete: (r) => setToDelete(r) }), [canManage])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Designations</CardTitle>
            <p className="text-sm text-muted-foreground">Manage designations.</p>
          </div>
          {canManage ? (<Button onClick={openCreate}>Add</Button>) : null}
        </CardHeader>
        <CardContent>
          <DataTable data={data} columns={columns} isLoading={isLoading} emptyText="No records found." />
        </CardContent>
      </Card>

      <FormDialog open={dialogOpen} onOpenChange={(o) => { if(!o) closeDialog(); else setDialogOpen(true) }} title={editing ? 'Edit' : 'Add'} formId="master-form" submitLabel={editing ? 'Update' : 'Create'} submitDisabled={createMutation.isPending || updateMutation.isPending}>
        <DesignationForm formId="master-form" defaultValues={editing} submitting={createMutation.isPending || updateMutation.isPending} onSubmit={(v) => submitItem(v as DesignationInput, (editing as any)?.id)} />
      </FormDialog>

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete {(toDelete as any)?.name || (toDelete as any)?.code}? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button variant="outline">Cancel</Button></AlertDialogCancel>
            <AlertDialogAction asChild><Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>Delete</Button></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}