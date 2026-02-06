import { apiClient } from "@/lib/api/client"

export type Designation = {
  id: string
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
  created_at?: string
}

export type DesignationInput = {
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
}

export async function fetchDesignations(): Promise<Designation[]> {
  const { data } = await apiClient.get(/api/v1/master/designations)
  return data?.data ?? data ?? []
}

export async function createDesignation(input: DesignationInput): Promise<Designation> {
  const { data } = await apiClient.post(/api/v1/master/designations, input)
  return data?.data ?? data
}

export async function updateDesignation(id: string, input: DesignationInput): Promise<Designation> {
  const { data } = await apiClient.put(/api/v1/master/designations/, input)
  return data?.data ?? data
}

export async function deleteDesignation(id: string): Promise<void> {
  await apiClient.delete(/api/v1/master/designations/)
}