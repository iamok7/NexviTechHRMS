import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { CostCenter, CostCenterInput } from "./api"
import { createCostCenter, deleteCostCenter, fetchCostCenters, updateCostCenter } from "./api"

const KEY = ["cost-centers"]

export function useCostCenters() {
  return useQuery({ queryKey: KEY, queryFn: fetchCostCenters })
}

export function useCreateCostCenter() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createCostCenter, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export function useUpdateCostCenter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CostCenterInput }) => updateCostCenter(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

export function useDeleteCostCenter() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteCostCenter, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export type { CostCenter, CostCenterInput }