import { useMutation, useQueryClient } from '@tanstack/react-query';
import { normalizeError } from '../api/http';
import { useNotify } from '../context/NotificationContext';

export function useAction<T, V>(
  operation: (variables: V) => Promise<T>,
  message: string,
  onDone?: (result: T) => void,
) {
  const client = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: (variables: V) => operation(variables),
    onSuccess: (result) => {
      void client.invalidateQueries();
      notify(message);
      onDone?.(result);
    },
    onError: (error) => notify(normalizeError(error).message, 'error'),
  });
}
