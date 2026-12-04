import { inDemoWorkspace } from '../utils/routes';
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import {accountKey,registerOffline} from '../services/courseDownloads';
import { initialWorkspace } from '../data/workspace';
const AppContext = createContext(null);
const workspaceKey = inDemoWorkspace() ? 'edunex-demo-workspace-v2' : 'edunex-workspace-v2';
// Start the Light + Navy release with a fresh preference, then honor explicit theme choices.
const themeKey = 'edunex-theme-v2';
function preferredTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch { return null; }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState('');
  const [themePreference, setThemePreference] = useState(preferredTheme);
  const theme = themePreference ?? 'light';
  const [workspace, setWorkspace] = useState(() => {
    try { return JSON.parse(localStorage.getItem(workspaceKey)) || initialWorkspace(); }
    catch { return initialWorkspace(); }
  });
  const [storageError, setStorageError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api('/auth/me', 'GET', null, controller.signal).then(({ user, demo }) => { setUser(user); setDemo(demo); if(!user) { try {localStorage.removeItem(accountKey);} catch { /* optional storage */ } } }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, []);
  useEffect(()=>{
    if(!user)return;
    try { if(user.role==='student'){localStorage.setItem(accountKey,user._id);registerOffline().catch(()=>{});}else localStorage.removeItem(accountKey); } catch { /* optional storage */ }
  },[user]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101c2c' : '#f5f8ff');
  }, [theme]);
  function setTheme(next) {
    setThemePreference(next);
    try { localStorage.setItem(themeKey, next); } catch { /* theme remains available for this session */ }
  }
  useEffect(() => {
    const sync = event => {
      if (event.key === workspaceKey && event.newValue) {
        try { setWorkspace(JSON.parse(event.newValue)); } catch { /* ignore invalid data */ }
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function updateWorkspace(update) {
    try {
      const stored = JSON.parse(localStorage.getItem(workspaceKey));
      const next = update(stored || workspace);
      localStorage.setItem(workspaceKey, JSON.stringify(next));
      setWorkspace(next);
      setStorageError('');
    } catch {
      setStorageError('Browser storage is unavailable or full. This change could not be saved.');
      throw new Error('The browser could not save this change.');
    }
  }
  async function signOut(destination = '/') {
    await api('/auth/logout', 'POST');
    try {localStorage.removeItem(accountKey);} catch { /* optional storage */ }
    window.location.replace(inDemoWorkspace() ? '/demo/login' : destination);
  }
  const preferences = user ? workspace.preferences[user._id] || {} : {};
  return <AppContext.Provider value={{ user, setUser, loaded, demo, error, theme, setTheme, signOut, workspace, updateWorkspace, storageError, preferences }}>{children}</AppContext.Provider>;
}
export const useApp = () => useContext(AppContext);
