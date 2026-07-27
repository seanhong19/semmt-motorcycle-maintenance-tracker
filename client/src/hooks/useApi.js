import { useCallback, useEffect, useState } from 'react';

/**
 * Minimal data-fetching hook: run an async function, expose
 * { data, loading, error, refetch, setData }.
 *
 * The original design export defined no loading or error states at all, so the
 * treatments those map to (Spinner / ErrorState) are new — see the report.
 *
 * @param {function} fetcher  must be stable (wrap in useCallback at the call site)
 * @param {boolean}  enabled  skip the request entirely when false
 */
export function useApi(fetcher, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);

  const run = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await fetcher());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [fetcher, enabled]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!enabled) {
        /*
         * Clear any previously fetched payload. Without this, a component that
         * flips from enabled to disabled — e.g. the motorcycle panel moving
         * from /:id/edit to /new — keeps serving the old record, which showed
         * up as the "Add" form arriving pre-filled with the last bike edited.
         */
        setData(null);
        setError(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await fetcher();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetcher, enabled]);

  return { data, loading, error, refetch: run, setData };
}

export default useApi;
