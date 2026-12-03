import {watchCourseChanges} from '../services/courseUpdates';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

export function useLoad(path, { retainOnNetworkError = false } = {}) {
  const [state, set] = useState({ path: null, data: null, error: '' });
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(Boolean(path));
  const reload = useCallback(() => { setPending(true); setRevision(value => value + 1); }, []);
  useEffect(() => watchCourseChanges(path, reload), [path, reload]);
  useEffect(() => {
    setPending(Boolean(path));
    if (!path) return;
    const controller = new AbortController();
    set(current => current.path === path ? { ...current, error: '' } : { path, data: null, error: '' });
    api(path, 'GET', null, controller.signal).then(data => {
      if (!controller.signal.aborted) set({ path, data, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) set(current => ({ path,
        data: retainOnNetworkError && (!error.status || error.status >= 500) && current.path === path ? current.data : null,
        error: error.message }));
    }).finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [path, revision, retainOnNetworkError]);
  return { ...(state.path === path ? state : { data: null, error: '' }), pending: Boolean(path) && (pending || state.path !== path), reload };
}

export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const run = async callback => {
    setPending(true);
    setError('');
    try { return await callback(); }
    catch (error) { setError(error.message || 'Something went wrong.'); }
    finally { setPending(false); }
  };
  return { run, pending, error, clearError: () => setError('') };
}
