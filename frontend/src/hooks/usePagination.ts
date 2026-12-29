import { useSearchParams } from 'react-router-dom';

export function usePagination() {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get('page') || 0);
  const page = Number.isSafeInteger(raw) && raw >= 0 ? raw : 0;
  const setPage = (next: number) =>
    setParams((current) => {
      const copy = new URLSearchParams(current);
      copy.set('page', String(next));
      return copy;
    });
  const setFilter = (name: string, value: string) =>
    setParams((current) => {
      const copy = new URLSearchParams(current);
      if (value) copy.set(name, value);
      else copy.delete(name);
      copy.delete('page');
      return copy;
    });
  return { page, size: 12, setPage, setFilter, params };
}
