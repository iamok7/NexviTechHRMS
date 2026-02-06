import { apiClient } from "@/lib/api/client"

export type Department = {
  id: string
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
  created_at?: string
}

export type DepartmentInput = {
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
}

export async function fetchDepartments(): Promise<Department[]> {
  const { data } = await apiClient.get(/api/v1/master/departments)
  return data?.data ?? data ?? []
}

export async function createDepartment(input: DepartmentInput): Promise<Department> {
  const { data } = await apiClient.post(/api/v1/master/departments, input)
  return data?.data ?? data
}

export async function updateDepartment(id: string, input: DepartmentInput): Promise<Department> {
  const { data } = await apiClient.put(/api/v1/master/departments/, input)
  return data?.data ?? data
}

export async function deleteDepartment(id: string): Promise<void> {
  await apiClient.delete(/api/v1/master/departments/)
}