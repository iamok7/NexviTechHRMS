import type { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import type { Designation } from "./api"

type ColumnOptions = { canManage: boolean; onEdit: (row: Designation) => void; onDelete: (row: Designation) => void }

export const Columns = ({ canManage, onEdit, onDelete }: ColumnOptions): ColumnDef<Designation>[] => [
  @(if(False){'{ accessorKey: "code", header: "Code" },'})
  { accessorKey: "name", header: "Name" },
  { accessorKey: "status", header: "Status" },
  {
    id: "actions",
    header: "Actions",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => {
      if (!canManage) return null
      const item = row.original
      return (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>Edit</Button>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDelete(item)}>Delete</Button>
        </div>
      )
    }
  }
]