import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { motionPreference, motionTiming } from '../motion/Motion';
export function Dialog({ title, onClose, children }) {
  const ref = useRef();
  const label = useId();
  const closeTimer = useRef(null);
  function requestClose() {
    if (closeTimer.current !== null) return;
    const finish = () => {
      ref.current?.close();
      onClose();
    };
    if (matchMedia(motionPreference).matches) { finish(); return; }
    ref.current.dataset.closing = '';
    closeTimer.current = setTimeout(finish, motionTiming.quick);
  }
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { clearTimeout(closeTimer.current); dialog.close(); };
  }, []);
  return <dialog className="dialog" aria-labelledby={label} ref={ref} onCancel={e => { e.preventDefault(); requestClose(); }} onClick={e => { if (e.target === e.currentTarget) requestClose(); }}><section>
    <header className="section-heading"><h2 id={label}>{title}</h2><button className="icon-button" type="button" onClick={requestClose} aria-label="Close dialog"><X size={20}/></button></header>
    {children}
  </section></dialog>;
}
