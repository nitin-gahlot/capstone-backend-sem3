import { useCallback, useEffect, useRef, useState } from 'react';

// Runs an async loader and tracks { data, loading, error }. Re-runs when deps change.
// Ignores responses from stale requests, so fast filter changes never show old data.
export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, pagination: null, loading: true, error: null });
  const requestId = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await run();
      if (id === requestId.current) setState({ data: res.data, pagination: res.pagination || null, loading: false, error: null });
    } catch (e) {
      if (id === requestId.current) setState((s) => ({ ...s, loading: false, error: e.message || 'Failed to load' }));
    }
  }, [run]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);

  return { ...state, reload, setData };
}

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ShopNest` : 'ShopNest';
  }, [title]);
}
