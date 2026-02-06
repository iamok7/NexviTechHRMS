import { useMemo, useState } from "react"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/data/data-table"
import { FormDialog } from "@/components/data/form-dialog"

import { useAuth } from "@/features/auth/auth-provider"
import { CostCenterForm } from "@/features/masters/cost-centers/costcenters-form"
import { costcentersColumns } from "@/features/masters/cost-centers/columns"
import type { CostCenter, CostCenterInput } from "@/features/masters/cost-centers/hooks"
import { useCostCenters, useCreateCostCenter, useDeleteCostCenter, useUpdateCostCenter } from "@/features/masters/cost-centers/hooks"

export function CostCentersPage() {
  const { role } = useAuth()
  const canManage = role === "hr" || role === "admin"

  const { data = [], isLoading } = useCostCenters()
  const createMutation = useCreateCostCenter()
  const updateMutation = useUpdateCostCenter()
  const deleteMutation = useDeleteCostCenter()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CostCenter | null>(null)
  const [toDelete, setToDelete] = useState<CostCenter | null>(null)

  const openCreate = () => { setEditing(null); setDialogOpen(true) }
  const openEdit = (row: CostCenter) => { setEditing(row); setDialogOpen(true) }
  const closeDialog = () => { setDialogOpen(false); setEditing(null) }

  const submitItem = async (values: CostCenterInput, id?: string) => {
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

  const columns = useMemo(() => costcentersColumns({ canManage, onEdit: openEdit, onDelete: (r) => setToDelete(r) }), [canManage])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>CostCenters</CardTitle>
            <p className="text-sm text-muted-foreground">Manage cost-centers.</p>
          </div>
          {canManage ? (<Button onClick={openCreate}>Add</Button>) : null}
        </CardHeader>
        <CardContent>
          <DataTable data={data} columns={columns} isLoading={isLoading} emptyText="No records found." />
        </CardContent>
      </Card>

      <FormDialog open={dialogOpen} onOpenChange={(o) => { if(!o) closeDialog(); else setDialogOpen(true) }} title={editing ? 'Edit' : 'Add'} formId="master-form" submitLabel={editing ? 'Update' : 'Create'} submitDisabled={createMutation.isPending || updateMutation.isPending}>
        <CostCenterForm formId="master-form" defaultValues={editing} submitting={createMutation.isPending || updateMutation.isPending} onSubmit={(v) => submitItem(v as CostCenterInput, (editing as any)?.id)} />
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