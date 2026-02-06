import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Grade, GradeInput } from "./api"
import { createGrade, deleteGrade, fetchGrades, updateGrade } from "./api"

const KEY = ["grades"]

export function useGrades() {
  return useQuery({ queryKey: KEY, queryFn: fetchGrades })
}

export function useCreateGrade() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createGrade, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export function useUpdateGrade() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: GradeInput }) => updateGrade(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

export function useDeleteGrade() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteGrade, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export type { Grade, GradeInput }