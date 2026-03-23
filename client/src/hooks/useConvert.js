import { useState, useCallback } from 'react';
import { convertPlaylist } from '../services/api.js';

export function useConvert() {
  const [state, setState] = useState({
    loading: false,
    error: null,
    result: null,
  });

  const convert = useCallback(async (spotifyUrl, storefront = 'us') => {
    setState({ loading: true, error: null, result: null });
    try {
      const result = await convertPlaylist(spotifyUrl, storefront);
      setState({ loading: false, error: null, result });
    } catch (err) {
      const message =
        err.response?.data?.error || err.message || 'Something went wrong';
      setState({ loading: false, error: message, result: null });
    }
  }, []);

  const reset = useCallback(() => {
    setState({ loading: false, error: null, result: null });
  }, []);

  return { ...state, convert, reset };
}
