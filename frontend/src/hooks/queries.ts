import { useQuery } from '@tanstack/react-query';
import { complaintService } from '../services/complaintService';
import { departmentService } from '../services/departmentService';
import { authService } from '../services/authService';

export const queryKeys = {
  complaints:  () => ['complaints'] as const,
  complaint:   (id: string) => ['complaints', id] as const,
  mapPoints:   () => ['complaints', 'map'] as const,
  history:     (id: string) => ['history', id] as const,
  stats:       () => ['stats'] as const,
  departments: () => ['departments'] as const,
  me:          () => ['me'] as const,
};

export function useComplaints() {
  return useQuery({
    queryKey: queryKeys.complaints(),
    queryFn:  () => complaintService.list(),
    staleTime: 45_000,   // slightly faster refresh for frequently checked list
    gcTime:    90_000,
  });
}

export function useComplaint(id: string, opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.complaint(id),
    queryFn:  () => complaintService.get(id),
    staleTime: 30_000,
    gcTime:    60_000,
    enabled:   (opts?.enabled ?? true) && !!id,
  });
}

export function useMapPoints() {
  return useQuery({
    queryKey: queryKeys.mapPoints(),
    queryFn:  () => complaintService.mapPoints(),
    staleTime: 30_000,   // map refreshes every 30s — new complaints appear quickly
    gcTime:    60_000,
  });
}

export function useComplaintHistory(id: string) {
  return useQuery({
    queryKey: queryKeys.history(id),
    queryFn:  () => complaintService.history(id),
    staleTime: 5 * 60_000,   // read-only after status changes
    gcTime:    15 * 60_000,
    enabled:   !!id,
  });
}

export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats(),
    queryFn:  () => complaintService.stats(),
    staleTime: 2 * 60_000,   // operator dashboard — refresh every 2 min
    gcTime:    5 * 60_000,
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: queryKeys.departments(),
    queryFn:  () => departmentService.list(),
    staleTime: 60 * 60_000,  // almost never changes
    gcTime:    4 * 60 * 60_000,
  });
}

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me(),
    queryFn:  () => authService.me(),
    staleTime: 15 * 60_000,  // profile rarely changes
    gcTime:    30 * 60_000,
    enabled:   !!localStorage.getItem('access_token'),
  });
}
