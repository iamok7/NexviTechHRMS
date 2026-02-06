import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Designation, DesignationInput } from "./api"
import { createDesignation, deleteDesignation, fetchDesignations, updateDesignation } from "./api"

const KEY = ["designations"]

export function useDesignations() {
  return useQuery({ queryKey: KEY, queryFn: fetchDesignations })
}

export function useCreateDesignation() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createDesignation, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export function useUpdateDesignation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DesignationInput }) => updateDesignation(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

export function useDeleteDesignation() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteDesignation, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export type { Designation, DesignationInput }