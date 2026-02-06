import { apiClient } from "@/lib/api/client"

export type Location = {
  id: string
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
  created_at?: string
}

export type LocationInput = {
  @(if(False){'code: string'})
  name: string
  status?: string
  description?: string | null
}

export async function fetchLocations(): Promise<Location[]> {
  const { data } = await apiClient.get(/api/v1/master/locations)
  return data?.data ?? data ?? []
}

export async function createLocation(input: LocationInput): Promise<Location> {
  const { data } = await apiClient.post(/api/v1/master/locations, input)
  return data?.data ?? data
}

export async function updateLocation(id: string, input: LocationInput): Promise<Location> {
  const { data } = await apiClient.put(/api/v1/master/locations/, input)
  return data?.data ?? data
}

export async function deleteLocation(id: string): Promise<void> {
  await apiClient.delete(/api/v1/master/locations/)
}