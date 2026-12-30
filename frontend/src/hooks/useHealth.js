import { useEffect, useState } from 'react';
import { healthApi } from '../services/api/health.js';

export function useHealth() {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let active = true;
    healthApi
      .getHealth()
      .then((data) => {
        if (active) setState({ loading: false, error: null, data });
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
