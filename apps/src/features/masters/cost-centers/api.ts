import { apiClient } from "@/lib/api/client"

export type CostCenter = {
  id: string
  @(if(True){'code: string'})
  name: string
  status?: string
  description?: string | null
  created_at?: string
}

export type CostCenterInput = {
  @(if(True){'code: string'})
  name: string
  status?: string
  description?: string | null
}

export async function fetchCostCenters(): Promise<CostCenter[]> {
  const { data } = await apiClient.get(/api/v1/master/cost-centers)
  return data?.data ?? data ?? []
}

export async function createCostCenter(input: CostCenterInput): Promise<CostCenter> {
  const { data } = await apiClient.post(/api/v1/master/cost-centers, input)
  return data?.data ?? data
}

export async function updateCostCenter(id: string, input: CostCenterInput): Promise<CostCenter> {
  const { data } = await apiClient.put(/api/v1/master/cost-centers/, input)
  return data?.data ?? data
}

export async function deleteCostCenter(id: string): Promise<void> {
  await apiClient.delete(/api/v1/master/cost-centers/)
}