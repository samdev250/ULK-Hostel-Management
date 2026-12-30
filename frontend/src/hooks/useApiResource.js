import { useCallback, useEffect, useRef, useState } from 'react';

export function useApiResource(request, deps = []) {
  const [state, setState] = useState({ loading: true, error: null, data: null, meta: null });
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    return Promise.resolve()
      .then(() => request())
      .then((response) => {
        if (id !== requestId.current) return null;
        setState({
          loading: false,
          error: null,
          data: response?.data ?? response ?? null,
          meta: response?.meta ?? null,
        });
        return response;
      })
      .catch((error) => {
        if (id !== requestId.current) return null;
        setState({ loading: false, error: error.message ?? 'Request failed', data: null, meta: null });
        return null;
      });
  }, deps);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, refresh: load };
}
