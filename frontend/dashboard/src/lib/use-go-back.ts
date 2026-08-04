import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/** Browser back when possible; otherwise navigate to a safe fallback route. */
export function useGoBack(fallbackPath: string) {
  const navigate = useNavigate();
  return useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(fallbackPath);
  }, [navigate, fallbackPath]);
}
