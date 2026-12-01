import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Filters kept in the URL (so a filtered view can be bookmarked or shared).
// update({ key: value }) sets a key, or removes it when the value is empty.
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const update = useCallback(
    (changes) => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        return next;
      }, { replace: true });
    },
    [setParams]
  );
  return [params, update];
}
