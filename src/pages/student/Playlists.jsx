import {useState} from 'react';
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {ArrowDown,ArrowUp,GripVertical,ListVideo,Lock,Play,Plus,SkipBack,SkipForward,Users} from 'lucide-react';
import {date,Empty,ErrorLine,Loading,PageTitle,useAction,useLoad} from '../../common';
import {api} from '../../services/api';
import {Dialog} from '../../components/common/Dialog';
import {playlistApi,PlaylistEditor,AddToPlaylist} from '../../components/learning/PlaylistControls';
import {LibraryButton,LibraryVideoPlayer,videoDuration} from '../../components/learning/LessonVideoSearch';

const thumbnail=item=>item.cover?'/api'+item.cover:item.videos[0]?'https://i.ytimg.com/vi/'+item.videos[0].id+'/mqdefault.jpg':null;
function Cover({item}) {
  const src=thumbnail(item);
  return src?<img className="playlist-cover" src={src} alt="" width="480" height="270" loading="lazy"/>:<div className="playlist-cover playlist-cover-empty"><ListVideo size={42}/></div>;
}
function Privacy({item}) {
  const Icon=item.privacy==='public'?Users:Lock;
  return <span className="inline-icon"><Icon size={14}/>{item.privacy==='public'?'Public':'Private'}</span>;
}
export function MyPlaylists() {
  const [params,setParams]=useSearchParams();
  const [query,setQuery]=useState(params.get('q')||'');
  const response=useLoad(playlistApi+'?'+new URLSearchParams({dashboard:'1',q:params.get('q')||'',category:params.get('category')||'',privacy:params.get('privacy')||'',sort:params.get('sort')||'',page:params.get('page')||'1'}));
  const [editor,setEditor]=useState(false);
  const [message,setMessage]=useState('');
  function update(key,value) {
    const next=new URLSearchParams(params);next.delete('page');
    if(value)next.set(key,value);else next.delete(key);setParams(next);
  }
  return <>
    <PageTitle title="My Playlists" text="Organize videos into a learning sequence that works for you."><button type="button" className="button primary" onClick={()=>setEditor(true)}><Plus size={17}/> Create Playlist</button></PageTitle>
    {message&&<p className="notice success" role="status">{message}</p>}
    <section className="surface panel stack"><form className="video-search-line" onSubmit={event=>{event.preventDefault();update('q',query.trim());}}>
      <label>Search Playlists<input value={query} maxLength={100} onChange={event=>{setQuery(event.target.value);if(!event.target.value)update('q','');}}/></label><button className="button subtle">Search</button>
    </form><div className="field-grid">
      <label>Category<select value={params.get('category')||''} onChange={event=>update('category',event.target.value)}><option value="">All categories</option>{response.data?.categories.map(category=><option key={category}>{category}</option>)}</select></label>
      <label>Visibility<select value={params.get('privacy')||''} onChange={event=>update('privacy',event.target.value)}><option value="">All Playlists</option><option value="private">Private</option><option value="public">Public</option></select></label>
      <label>Sort playlists<select value={params.get('sort')||''} onChange={event=>update('sort',event.target.value)}><option value="">Recently Updated</option><option value="played">Recently Played</option></select></label>
    </div>{response.data&&<p>{response.data.totalPlaylists} total playlists · {response.data.total} matching</p>}</section>
    {!response.data?<Loading error={response.error}/>:response.data.items.length?<div className="playlist-grid">{response.data.items.map(item=><article className="surface playlist-card" key={item._id}>
      <Link className="playlist-cover-link" to={'/playlists/'+item._id}><Cover item={item}/></Link>
      <div className="panel stack"><h2><Link to={'/playlists/'+item._id}>{item.name}</Link></h2>{item.description&&<p className="playlist-description">{item.description}</p>}
        <small>{item.totalVideos} videos · Updated {date(item.updatedAt)}</small><Privacy item={item}/>{item.category&&<span className="tag fit">{item.category}</span>}
        <div className="row-actions">{item.totalVideos>0?<Link className="button primary" to={'/playlists/'+item._id+'?play=1'}><Play size={16}/> Play All</Link>:<Link className="button subtle" to="/videos">Find videos</Link>}
          <Link className="button subtle" to={'/playlists/'+item._id}>Open playlist</Link>
        </div>
        <PlaylistActions item={item} reload={response.reload} onMessage={setMessage}/>
      </div>
    </article>)}</div>:<Empty icon={ListVideo}>{params.size?'No playlists match these filters.':'Create your first playlist, then add videos from Video Learning.'}</Empty>}
    {response.data?.pages>1&&<div className="pager"><button type="button" className="button subtle" disabled={response.data.page===1} onClick={()=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('page',response.data.page-1);return next;})}>Previous</button><span>Page {response.data.page} of {response.data.pages}</span><button type="button" className="button subtle" disabled={response.data.page===response.data.pages} onClick={()=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('page',response.data.page+1);return next;})}>Next</button></div>}
    {editor&&<Dialog title="Create Playlist" onClose={()=>setEditor(false)}><PlaylistEditor onCancel={()=>setEditor(false)} onSaved={()=>{setEditor(false);setMessage('Playlist created.');response.reload();}}/></Dialog>}
  </>;
}
function PlaylistActions({item,reload,onMessage=()=>{},onDeleted}) {
  const [dialog,setDialog]=useState('');
  const [share,setShare]=useState('');
  const action=useAction();
  async function shareLink() {
    const {path}=await api(playlistApi+'/'+item._id+'/share');
    const url=window.location.origin+path;setShare(url);
    try {await navigator.clipboard.writeText(url);onMessage('Playlist link copied.');} catch {onMessage('Copy the playlist link below.');}
  }
  if(!item.isOwner)return null;
  return <div className="stack"><details className="playlist-menu"><summary>More Options</summary><div className="row-actions">
    <button type="button" className="button subtle" onClick={()=>setDialog('edit')}>Edit Playlist</button>
    <button type="button" className="button subtle" onClick={()=>setDialog('duplicate')}>Duplicate Playlist</button>
    {item.privacy==='public'&&<button type="button" className="button subtle" disabled={action.pending} onClick={()=>action.run(shareLink)}>Share Playlist</button>}
    <button type="button" className="button subtle" onClick={()=>setDialog('delete')}>Delete Playlist</button>
  </div></details>
  {share&&<label>Playlist share link<input readOnly value={share} onFocus={event=>event.target.select()}/></label>}
  <ErrorLine>{action.error}</ErrorLine>
  {dialog&&<Dialog title={dialog==='edit'?'Edit Playlist':dialog==='delete'?'Delete Playlist':'Duplicate Playlist'} onClose={()=>setDialog('')}>
    {dialog==='edit'?<PlaylistEditor item={item} onCancel={()=>setDialog('')} onSaved={()=>{setDialog('');reload();onMessage('Playlist updated.');}}/>:
      dialog==='delete'?<div className="stack"><p>Delete “{item.name}”? Videos in your saved library will stay available.</p><button type="button" className="button primary" disabled={action.pending} onClick={()=>action.run(async()=>{await api(playlistApi+'/'+item._id,'DELETE');setDialog('');onMessage('Playlist deleted.');reload();onDeleted?.();})}>Confirm Delete</button><ErrorLine>{action.error}</ErrorLine></div>:
      <form className="stack" onSubmit={event=>{event.preventDefault();const name=new FormData(event.currentTarget).get('name');action.run(async()=>{await api(playlistApi+'/'+item._id+'/duplicate','POST',{name});setDialog('');reload();onMessage('Private playlist copy created.');});}}>
        <label>New playlist name<input name="name" defaultValue={(item.name.slice(0,70)+' copy')} required maxLength={80}/></label><button className="button primary" disabled={action.pending}>Create copy</button><ErrorLine>{action.error}</ErrorLine>
      </form>}
  </Dialog>}
  </div>;
}

export function PlaylistDetail() {
  const {playlistId}=useParams();
  const response=useLoad(playlistApi+'/'+encodeURIComponent(playlistId));
  const navigate=useNavigate();
  const [params,setParams]=useSearchParams();
  const [status,setStatus]=useState('');
  const action=useAction();
  if(!response.data)return <><Link className="text-link" to="/playlists">My Playlists</Link><Loading error={response.error}/></>;
  const item=response.data;
  const current=item.videos.findIndex(video=>video.id===params.get('video'));
  const position=current<0?0:current;
  const video=item.videos[position];
  const playing=params.get('play')==='1';
  function select(videoId) {setStatus('');setParams({play:'1',video:videoId});}
  function reorder(from,to) {
    if(from===to||action.pending||from<0||to<0||to>=item.videoIds.length)return;
    const videoIds=[...item.videoIds],moving=videoIds.splice(from,1)[0];videoIds.splice(to,0,moving);
    action.run(async()=>{await api(playlistApi+'/'+item._id+'/reorder','PUT',{videoIds,revision:item.revision});response.reload();setStatus('Playlist order saved.');});
  }
  return <>
    <Link className="text-link" to="/playlists">My Playlists</Link>
    <PageTitle title={item.name} text={item.description}/>
    {status&&<p role="status" className="notice success">{status}</p>}
    <div className="playlist-detail-layout">
      <aside className="surface stack playlist-summary"><Cover item={item}/><div className="panel stack"><Privacy item={item}/><p>{item.totalVideos} videos · Created {date(item.createdAt)}</p>{item.category&&<span className="tag fit">{item.category}</span>}{item.topic&&<Link className="text-link" to={'/videos?'+new URLSearchParams({q:item.topic})}>{item.topic}</Link>}
        {video&&<button type="button" className="button primary" onClick={()=>select(item.videoIds[0])}><Play size={16}/> Play All</button>}
        {item.lastVideoId&&item.videoIds.includes(item.lastVideoId)&&<button className="button subtle" type="button" onClick={()=>select(item.lastVideoId)}>Resume playlist</button>}
        <PlaylistActions item={item} reload={response.reload} onMessage={setStatus} onDeleted={()=>navigate('/playlists')}/>
      </div></aside>
      <div className="stack">
        {playing&&video&&<section className="surface panel stack">
          <h2>Now playing</h2><PlaylistPlayer key={item._id+':'+video.id} item={item} video={video} onEnded={()=>{
            if(position+1<item.videos.length)select(item.videos[position+1].id);else setStatus('You reached the end of this playlist.');
          }}/>
          <h3>{video.title}</h3><p>{video.channel}</p>
          <div className="row-actions"><button type="button" className="button subtle" disabled={position===0} onClick={()=>select(item.videos[position-1].id)}><SkipBack size={16}/> Previous Video</button>
            <button type="button" className="button subtle" disabled={position+1===item.videos.length} onClick={()=>select(item.videos[position+1].id)}>Next Video <SkipForward size={16}/></button>
            <LibraryButton video={video}/>
          </div>
          <progress aria-label="Playlist position" max={item.totalVideos} value={position+1}/><small>Video {position+1} of {item.totalVideos}. If playback pauses between videos, press Play in the player.</small>
        </section>}
        <section className="surface panel stack"><div className="section-heading"><h2>Playlist videos</h2>{item.isOwner&&<Link className="button subtle" to="/videos">Find more videos</Link>}</div>
          {item.isOwner&&item.totalVideos>1&&<p className="muted">Drag a video to reorder, or use its Move up and Move down buttons.</p>}
          {item.videos.length?<ol className="playlist-video-list">{item.videos.map((entry,index)=><li className={'playlist-video-row'+(playing&&video?.id===entry.id?' current':'')} key={entry.id}
            draggable={item.isOwner&&!action.pending} onDragStart={event=>event.dataTransfer.setData('text/plain',String(index))}
            onDragOver={event=>{if(item.isOwner)event.preventDefault();}} onDrop={event=>{event.preventDefault();if(item.isOwner){const source=event.dataTransfer.getData('text/plain');if(/^\d+$/.test(source))reorder(Number(source),index);}}}>
            <span className="playlist-position">{index+1}</span>{item.isOwner&&<span className="playlist-drag" title="Drag to reorder" aria-hidden="true"><GripVertical size={18}/></span>}
            <button className="playlist-thumbnail-button" type="button" onClick={()=>select(entry.id)} aria-label={'Play '+entry.title}><img src={'https://i.ytimg.com/vi/'+entry.id+'/mqdefault.jpg'} alt="" width="160" height="90" loading="lazy"/></button>
            <div className="playlist-video-info"><button className="text-button" type="button" onClick={()=>select(entry.id)} aria-current={playing&&video?.id===entry.id?'true':undefined}>{entry.title}</button><small>{entry.channel}{entry.duration?' · '+videoDuration(entry.duration):''}</small>
              <div className="row-actions">{item.isOwner&&<>
                <button type="button" className="icon-button" aria-label={'Move up '+entry.title} disabled={index===0||action.pending} onClick={()=>reorder(index,index-1)}><ArrowUp size={16}/></button>
                <button type="button" className="icon-button" aria-label={'Move down '+entry.title} disabled={index===item.totalVideos-1||action.pending} onClick={()=>reorder(index,index+1)}><ArrowDown size={16}/></button>
                <button className="text-button" type="button" disabled={action.pending} onClick={()=>action.run(async()=>{await api(playlistApi+'/'+item._id+'/videos/'+entry.id,'DELETE');response.reload();setStatus('Video removed from this playlist.');})}>Remove</button>
              </>}
                <details><summary>Video options</summary><div className="stack"><AddToPlaylist video={entry} topic={item.topic}/><Link className="text-link" to={'/videos/watch/'+entry.id}>Open video workspace</Link><a className="text-link" href={'https://www.youtube.com/watch?v='+entry.id} target="_blank" rel="noreferrer">Open on YouTube</a></div></details>
              </div>
            </div>
          </li>)}</ol>:<Empty icon={ListVideo}>Add videos from search results or your saved library.</Empty>}
          <ErrorLine>{action.error}</ErrorLine>
        </section>
      </div>
    </div>
  </>;
}
function PlaylistPlayer({item,video,onEnded}) {
  const [failed,setFailed]=useState(video.unavailable||false);
  const availability=useLoad('/youtube/videos/'+video.id);
  const [error,setError]=useState('');
  return failed||availability.data?.available===false?<Empty>This video is unavailable to embed. Choose the next video or <a className="text-link" href={'https://www.youtube.com/watch?v='+video.id} target="_blank" rel="noreferrer">open it on YouTube</a>.</Empty>:<>
    <LibraryVideoPlayer video={video} autoplay onUnavailable={()=>setFailed(true)} onEnded={onEnded} onPlay={()=>{
      api(playlistApi+'/'+item._id+'/play','POST',{videoId:video.id}).catch(error=>setError(error.message));
    }}/><ErrorLine>{error}</ErrorLine>
  </>;
}
