import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Location, LocationInput } from "./api"
import { createLocation, deleteLocation, fetchLocations, updateLocation } from "./api"

const KEY = ["locations"]

export function useLocations() {
  return useQuery({ queryKey: KEY, queryFn: fetchLocations })
}

export function useCreateLocation() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createLocation, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export function useUpdateLocation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: LocationInput }) => updateLocation(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

export function useDeleteLocation() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteLocation, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) })
}

export type { Location, LocationInput }