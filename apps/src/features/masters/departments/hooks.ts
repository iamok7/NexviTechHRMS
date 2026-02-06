import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Department, DepartmentInput } from "./api"
import { createDepartment, deleteDepartment, fetchDepartments, updateDepartment } from "./api"

const KEY = ["departments"]

export function useDepartments() {
  return useQuery({ queryKey: KEY, queryFn: fetchDepartments })
}

export function useCreateDepartment() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createDepartment, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export function useUpdateDepartment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DepartmentInput }) => updateDepartment(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

export function useDeleteDepartment() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteDepartment, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export type { Department, DepartmentInput }