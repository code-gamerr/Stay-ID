import { useMutation } from '@tanstack/react-query';
import { searchAadhaar } from '../api/queries';

export function useTenantLookup() {
  return useMutation({
    mutationFn: searchAadhaar,
  });
}
