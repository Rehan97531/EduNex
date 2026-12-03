import { useEffect, useState } from 'react';
import { Empty, ErrorLine, Loading } from '../../common';
import { useAction, useLoad } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { Dialog } from '../common/Dialog';
import { LibraryVideoPlayer, VideoOptions, VideoWatch } from './LessonVideoSearch';

export function RecommendedVideos({ path, admin = false, onSelectOfficial, onBrowse, fallbackTopic }) {
  const [video, select] = useState(null);
  const [unavailable, setUnavailable] = useState(new Set());
  const [limit, setLimit] = useState(4);
  const [queued, setQueued] = useState(false);
  const result = useLoad(path);
  const action = useAction();
  const { reload } = result;
  const refreshing = result.data?.refreshing;
  useEffect(() => {
    if (!refreshing && !queued) return;
    const timer = setInterval(reload, 12000);
    const stop = setTimeout(() => { clearInterval(timer); setQueued(false); }, 60000);
    return () => { clearInterval(timer); clearTimeout(stop); };
  }, [refreshing, queued, reload]);
  const items = result.data?.items || [];
  const needsConfiguration=result.data?.status==='configuration_required';
  const youtubeSearch=fallbackTopic && 'https://www.youtube.com/results?'+new URLSearchParams({search_query:fallbackTopic});
  const statusText={configuration_required:youtubeSearch?'Live recommendations are unavailable. Search YouTube for this lesson, then paste a video link above or upload a video.':'Live YouTube recommendations need a server connection.',search_failed:result.data?.errorCode==='quota_limited'?'YouTube search quota is temporarily limited. Existing videos remain available; retry later.':'Video search failed temporarily. You can retry.',searching:'Searching for lesson videos…',no_matches:'No matching videos were found. Try Search videos with a shorter topic or a different channel.'}[result.data?.status];
  const visible = items.slice(0, onBrowse ? 2 : limit);
  const featured = onBrowse ? visible.find(item => item.id === video?.id) || visible[0] : undefined;
  return <section className="surface panel stack lesson-video-finder">
    <div className="section-heading">
      <h2>Recommended YouTube Videos</h2>
      {onBrowse && <button type="button" className="button subtle" onClick={onBrowse}>Browse all videos</button>}
      {admin && !needsConfiguration && <button type="button" className="button subtle" disabled={action.pending} onClick={() => action.run(async () => {
        const data = await api(path, 'POST');
        setQueued(data.refreshing);
        reload();
      })}>Refresh recommendations</button>}
    </div>
    {queued && <p role="status">Recommendation refresh queued.</p>}
    <ErrorLine>{action.error}</ErrorLine>
    {result.data?.message && <p className="notice" role="status">{result.data.message}</p>}
    {statusText && <p className="notice" role="status">{statusText}</p>}
    {needsConfiguration && youtubeSearch && <a className="button subtle fit" href={youtubeSearch} target="_blank" rel="noopener noreferrer">Search this lesson on YouTube</a>}
    {result.data?.errorCode && !needsConfiguration && <button type="button" className="button subtle fit" disabled={action.pending} onClick={reload}>Retry video search</button>}
    {featured && (unavailable.has(featured.id)
      ? <Empty>This video is unavailable to embed. Choose another video below.</Empty>
      : <LibraryVideoPlayer key={featured.id} video={featured}
          onUnavailable={() => setUnavailable(current => new Set([...current, featured.id]))}/>)}
    {!result.data ? <Loading error={result.error}/> : items.length ? <VideoOptions items={visible} onSelect={select}
      title="Lesson recommendations" cards={!admin && !onBrowse} rows selectedId={featured?.id}/>
      : !statusText && <Empty>{refreshing ? 'Recommendations are being prepared.' : 'No related videos are available for this lesson yet.'}</Empty>}
    {!onBrowse && items.length > limit && <button type="button" className="button subtle fit" onClick={() => setLimit(limit + 4)}>Load more recommendations</button>}
    {!onBrowse && video && <Dialog title="Watch recommended video" onClose={() => select(null)}>
      <VideoWatch video={video} related={items} onSelect={select} onBack={() => select(null)} backLabel={admin ? 'Back to course editor' : 'Back to lesson'}
        onSelectOfficial={onSelectOfficial && (item => { onSelectOfficial(item); select(null); })}/>
    </Dialog>}
  </section>;
}
