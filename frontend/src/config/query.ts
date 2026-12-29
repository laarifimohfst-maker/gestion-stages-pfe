import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/http';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: (count, error) =>
        count < 1 &&
        !(error instanceof ApiError && [400, 401, 403, 404, 409].includes(error.status)),
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});
