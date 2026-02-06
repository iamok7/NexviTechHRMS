import { apiClient } from "@/lib/api/client"

export type Grade = {
  id: string
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
  created_at?: string
}

export type GradeInput = {
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
}

export async function fetchGrades(): Promise<Grade[]> {
  const { data } = await apiClient.get(/api/v1/master/grades)
  return data?.data ?? data ?? []
}

export async function createGrade(input: GradeInput): Promise<Grade> {
  const { data } = await apiClient.post(/api/v1/master/grades, input)
  return data?.data ?? data
}

export async function updateGrade(id: string, input: GradeInput): Promise<Grade> {
  const { data } = await apiClient.put(/api/v1/master/grades/, input)
  return data?.data ?? data
}

export async function deleteGrade(id: string): Promise<void> {
  await apiClient.delete(/api/v1/master/grades/)
}