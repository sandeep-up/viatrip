import { useEffect, useState, useCallback } from "react";

/**
 * Minimal data-fetching hook for read endpoints.
 *
 *   const { data, loading, error, refetch } = useFetch(() => packagesApi.list(), [deps]);
 *
 * `fetcher` must return a promise. `deps` re-runs the fetch when they change.
 * Guards against setting state after unmount.
 */
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const run = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.resolve(fetcher())
      .then((res) => { if (!cancelled) setData(res); })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || err.message || "Failed to load");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(run, [run]);

  return { data, loading, error, refetch: run };
}
