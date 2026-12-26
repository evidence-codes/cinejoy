import { useEffect, useRef, useState } from 'react';
import type { FilterMode } from '@/features/adblock/rules';
import { applyFilter } from '@/services/webview/contentFilter';

export type FilterStatus = 'loading' | 'ready' | 'failed';

/** Keeps the native rules in step with the settings, and reports each change after the first. */
export function useContentFilter(mode: FilterMode, allowlist: readonly string[], onChange: () => void): FilterStatus {
  const [status, setStatus] = useState<FilterStatus>('loading');
  const notify = useRef(onChange);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const started = useRef(false);

  useEffect(() => {
    notify.current = onChange;
  });

  useEffect(() => {
    let current = true;
    // One at a time, so a slow compile cannot overwrite a newer choice.
    queue.current = queue.current.then(async () => {
      if (!current) return;
      const next = await applyFilter(mode, allowlist).then((): FilterStatus => 'ready', (): FilterStatus => 'failed');
      if (!current) return;
      setStatus(next);
      if (started.current) notify.current();
      started.current = true;
    });
    return () => {
      current = false;
    };
  }, [mode, allowlist]);

  return status;
}
