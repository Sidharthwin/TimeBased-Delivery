import { useCallback, useEffect, useState } from "react";

// Load data from an API call and expose { data, loading, error, reload }.
// `load` should return the API response; `select` picks the part to keep.
// Pass a stable `key` (e.g. a filter value): when it changes the data reloads.
export function useApiData(load, { key = "", select = (res) => res?.data, initial = null } = {}) {
  const [state, setState] = useState({ data: initial, loading: true, error: "", forKey: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((res) => !cancelled && setState({ data: select(res) ?? initial, loading: false, error: "", forKey: key }))
      .catch((err) => !cancelled && setState({ data: initial, loading: false, error: err.message, forKey: key }));
    return () => {
      cancelled = true;
    };
    // `load`/`select` are inline functions; `key` and `attempt` decide when to refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  // reload({ quiet: true }) refreshes in the background, keeping the current
  // data on screen (used after an action so the page doesn't flash "Loading").
  const reload = useCallback((options) => {
    if (!options?.quiet) setState((prev) => ({ ...prev, loading: true, error: "" }));
    setAttempt((n) => n + 1);
  }, []);
  // While a new key is loading, don't show results that belong to the old one.
  const stale = state.forKey !== key;
  return {
    data: stale ? initial : state.data,
    loading: stale || state.loading,
    error: stale ? "" : state.error,
    reload,
  };
}
