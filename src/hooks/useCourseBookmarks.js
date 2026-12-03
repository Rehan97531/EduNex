import { useEffect, useState } from 'react';

const storageKey = 'edunex-course-bookmarks';

function readBookmarks() {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey));
    return new Set(Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function useCourseBookmarks() {
  const [saved, setSaved] = useState(readBookmarks);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function sync(event) {
      if (event.key === storageKey || event.key === null) setSaved(readBookmarks());
    }

    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function toggle(id) {
    const next = readBookmarks();
    const removing = next.delete(id);
    if (!removing) next.add(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]));
      setSaved(next);
      setMessage('');
    } catch {
      setMessage('Course bookmarks could not be saved on this device.');
    }
  }

  return { saved, toggle, message };
}
