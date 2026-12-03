import { useEffect, useRef } from 'react';

let youtube;
function playerAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!youtube) youtube = new Promise(resolve => {
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { resolve(window.YT); previous?.(); };
    script.onerror = () => { youtube = null; resolve(null); script.remove(); };
    document.head.appendChild(script);
  });
  return youtube;
}

export function YouTubeLesson({ id, title, showExternalLink = true, start = 0, onProgress, onUnavailable, onEnded, onPlay, autoplay = false }) {
  const frame = useRef();
  const update = useRef(onProgress);
  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;
  update.current = onProgress;
  const events=useRef({onEnded,onPlay});
  events.current={onEnded,onPlay};
  const tracking = Boolean(onProgress || onUnavailable || onEnded || onPlay);
  useEffect(() => {
    if (!tracking) return;
    let active = true;
    let player;
    let timer;
    const save = () => {
      const position = player?.getCurrentTime?.();
      if (Number.isFinite(position)) update.current?.(Math.floor(position));
    };
    playerAPI().then(YT => {
      if (!active || !YT?.Player || !frame.current) return;
      player = new YT.Player(frame.current, { events: { onStateChange: event => {
        if (!active) return;
        if (timer) clearInterval(timer);
        if ([0, 1, 2].includes(event.data)) save();
        if (event.data === 1) {events.current.onPlay?.();timer = setInterval(save, 15000);}
        if (event.data === 0) events.current.onEnded?.();
      }, onError: () => { if (active) unavailable.current?.(); } } });
    });
    return () => {
      active = false;
      if (timer) clearInterval(timer);
      if (player) queueMicrotask(() => { try { player.destroy?.(); } catch { /* The iframe may already be gone. */ } });
    };
  }, [tracking, id]);
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  const params = new URLSearchParams();
  if (autoplay) params.set('autoplay','1');
  params.set('playsinline','1');
  if (start > 0) params.set('start', String(start));
  if (tracking) { params.set('enablejsapi', '1'); params.set('origin', window.location.origin); }
  return <div className="stack">
    <div className="lesson-video-embed">
      <iframe ref={frame} className="lesson-video-frame" src={'https://www.youtube-nocookie.com/embed/' + id + (params.size ? '?' + params : '')} title={title + ' video'}
        loading="lazy" allow="autoplay; encrypted-media; picture-in-picture;" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
    </div>
    {showExternalLink && <a className="text-link fit" href={'https://www.youtube.com/watch?v=' + id} target="_blank" rel="noreferrer">Watch on YouTube</a>}
  </div>;
}
