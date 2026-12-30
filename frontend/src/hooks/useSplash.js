import { useEffect, useState } from 'react';
import { splashApi } from '../services/api/splash.js';

export function useSplash() {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let active = true;
    splashApi
      .getSplash()
      .then((response) => {
        if (active) setState({ loading: false, error: null, data: response?.data ?? null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: error.message, data: null });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
