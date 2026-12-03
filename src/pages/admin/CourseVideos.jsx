import { useState } from 'react';
import { Link } from 'react-router-dom';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { Dialog } from '../../components/common/Dialog';
import { LessonVideoSearch, VideoWatch } from '../../components/learning/LessonVideoSearch';
import { RecommendedVideos } from '../../components/learning/RecommendedVideos';
import { useAction, useLoad } from '../../hooks/useRequest';
import { api } from '../../services/api';

export function YouTubeDiscovery() {
  return <>
    <PageTitle title="YouTube Discovery" text="Search and preview educational videos by topic or channel.">
      
    </PageTitle>
    <section className="surface panel stack"><LessonVideoSearch inline live/></section>
  </>;
}

export function AdminCourseVideos() {
  const [page, setPage] = useState(1);
  const [course, setCourse] = useState('');
  const list = useLoad('/studio?page=' + page);
  const options = list.data?.items.filter(item => item.status !== 'archived') || [];
  const selected = options.find(option => option._id === course) || options[0];
  return <>
    <PageTitle title="Course Video Management" text="Preview videos and manage their approval and assignment by lesson."></PageTitle>
    <section className="surface panel stack">
      {!list.data ? <Loading error={list.error}/> : <>
        <label>Course<select aria-label="Course" value={selected?._id || ''} onChange={event => setCourse(event.target.value)}>
          {!selected && <option value="">No editable courses</option>}
          {options.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>
        {list.data.pages > 1 && <div className="pager">
          <button type="button" className="button subtle" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous courses</button>
          <span>Page {page} of {list.data.pages}</span>
          <button type="button" className="button subtle" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next courses</button>
        </div>}
      </>}
    </section>
    {selected && <CourseAssignments key={selected._id} courseId={selected._id}/>}
  </>;
}


function PreferredChannel({courseId,current,onSave}) {
  const [query,setQuery]=useState('');
  const [channels,setChannels]=useState([]);
  const [searched,setSearched]=useState(false);
  const action=useAction();
  const save=channelId=>action.run(async()=>{
    await api('/studio/'+courseId+'/discovery-settings','PUT',{channelId});
    setChannels([]);onSave();
  });
  return <div className="stack">
    <h3>Preferred YouTube channel</h3>
    <p>{current?'Current preference: '+current.title:'No preference: discover relevant videos across YouTube.'}</p>
    <form className="video-search-line" onSubmit={event=>{event.preventDefault();action.run(async()=>{setChannels((await api('/youtube/channels?'+new URLSearchParams({q:query.trim()}))).items);setSearched(true);});}}>
      <label>Find a preferred channel (optional)<input value={query} onChange={event=>{setQuery(event.target.value);setChannels([]);setSearched(false);}} placeholder="Channel name or @handle" minLength={2} maxLength={200} required/></label>
      <button type="submit" className="button subtle" disabled={action.pending}>{action.pending?'Checking…':'Find channel'}</button>
      {current&&<button type="button" className="button subtle" disabled={action.pending} onClick={()=>save('')}>Clear preference</button>}
    </form>
    {searched&&!channels.length&&<p role="status">No channels found. Try a channel @handle or a different name.</p>}
    {channels.length>0&&<div className="row-actions">{channels.map(channel=><button className="button subtle" type="button" key={channel.id} disabled={action.pending} onClick={()=>save(channel.id)}>Prefer {channel.title}</button>)}</div>}
    <ErrorLine>{action.error}</ErrorLine>
  </div>;
}

function CourseAssignments({ courseId }) {
  const overview = useLoad('/studio/' + courseId + '/video-overview');
  const [sectionId, setSection] = useState('');
  const [lessonId, setLesson] = useState('');
  if (!overview.data) return <Loading error={overview.error}/>;
  const { title, sections, preferredChannel } = overview.data;
  const section = sections.find(item => item._id === sectionId) || sections[0];
  const lesson = section?.lessons.find(item => item._id === lessonId) || section?.lessons[0];
  return <>
    <section className="surface panel stack">
      <PreferredChannel courseId={courseId} current={preferredChannel} onSave={overview.reload}/>
      <div className="field-grid">
        <label>Section<select aria-label="Section" value={section?._id || ''} onChange={event => { setSection(event.target.value); setLesson(''); }}>
          {!sections.length && <option value="">No sections</option>}
          {sections.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>
        <label>Lesson<select aria-label="Lesson" value={lesson?._id || ''} onChange={event => setLesson(event.target.value)}>
          {!section?.lessons.length && <option value="">No study lessons</option>}
          {section?.lessons.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>
      </div>
      <div className="table-wrap"><table className="data-table">
        <thead><tr>{['Course', 'Lesson', 'Assigned', 'Official', 'Approval decisions', 'Updated', 'Actions'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{section?.lessons.map(item => <tr key={item._id}>
          <td>{title}</td><th scope="row">{item.title}</th><td>{item.assigned}</td><td>{item.official}</td>
          <td>{item.assigned} approved · {item.rejected} rejected</td><td>{item.updatedAt ? date(item.updatedAt) : '—'}</td>
          <td><button type="button" className="button subtle" onClick={() => setLesson(item._id)}>Manage {item.title}</button></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    {lesson ? <LessonAssignments key={lesson._id+':'+(preferredChannel?.id||'all')} {...{ courseId, lesson }} courseTitle={title} refreshOverview={overview.reload}/>
      : <Empty>Add study lessons in the course editor to assign videos.</Empty>}
  </>;
}

function LessonAssignments({ courseId, lesson, courseTitle, refreshOverview }) {
  const path = '/studio/' + courseId + '/lessons/' + lesson._id + '/videos';
  const data = useLoad(path);
  const action = useAction();
  const [selection, setSelection] = useState('');
  const [status, setStatus] = useState('official');
  const [replacement, setReplacement] = useState(null);
  const [watching, setWatching] = useState(null);
  const [notice, setNotice] = useState('');
  const entries = data.data?.entries || [];
  function append(video) {
    setSelection(old => [...new Set([...old.split('\n').filter(Boolean), video.id])].join('\n'));
    setNotice(video.title + ' added to the assignment form.');
  }
  function updated() { data.reload(); refreshOverview(); }
  return <>
    <section className="surface panel stack">
      <div className="section-heading"><div><h2>{lesson.title}</h2><p>Find videos by topic or channel and choose which belong in this lesson.</p></div>
        <LessonVideoSearch lessonTitle={lesson.title} courseTitle={courseTitle} live onSelectOfficial={append}/>
      </div>
      <form className="stack" onSubmit={event => {
        event.preventDefault();
        action.run(async () => {
          const videos = selection.split('\n').map(item => item.trim()).filter(Boolean);
          await api(path, 'PUT', { videos, status, ...(replacement && { replaceId: replacement.video.id }) });
          setSelection(''); setReplacement(null); setNotice('Video assignments updated.'); updated();
        });
      }}>
        <label>Video links or IDs<textarea value={selection} maxLength={3200} rows={3} required onChange={event => setSelection(event.target.value)}
          placeholder="Enter up to eight YouTube links or IDs, one per line."/></label>
        <label>Approval status<select value={status} onChange={event => setStatus(event.target.value)}>
          <option value="official">Approve as official video</option><option value="approved">Approve as recommended video</option><option value="rejected">Reject recommendation</option>
        </select></label>
        {replacement && <p role="status">Replacing {replacement.video.title}.</p>}
        <div className="row-actions">
          <button type="submit" className="button primary" disabled={action.pending || !selection.trim()}>Save video assignments</button>
          {replacement && <button type="button" className="button subtle" onClick={() => setReplacement(null)}>Cancel replacement</button>}
        </div>
      </form>
      {notice && <p role="status">{notice}</p>}<ErrorLine>{action.error || data.error}</ErrorLine>
      <h3>Assigned videos</h3>
      {!data.data ? <Loading error={data.error}/> : <>
        {data.data.official.filter(item => !entries.some(entry => entry.video.id === item.id && entry.status === 'official')).map(item =>
          <div className="data-row" key={item.id}><button type="button" className="button subtle" onClick={() => setWatching(item)}>{item.title}</button>
            <Link className="text-link" to={'/studio/' + courseId}>Edit original lesson video</Link></div>)}
        {entries.map((item,index) => <div className="data-row" key={item._id}><div><strong>{item.video.title}</strong><small className="capitalize">{item.status} · {date(item.updatedAt)}</small></div>
          <div className="row-actions">
            <label>Approval<select value={item.status} disabled={action.pending} onChange={event=>action.run(async()=>{await api(path,'PUT',{videos:[item.video.id],status:event.target.value});updated();})}><option value="official">Official</option><option value="approved">Recommended</option><option value="rejected">Rejected</option></select></label>
            {[-1,1].map(offset=><button key={offset} type="button" className="button subtle" disabled={action.pending||index+offset<0||index+offset>=entries.length} aria-label={'Move '+item.video.title+(offset<0?' up':' down')} onClick={()=>action.run(async()=>{const ids=entries.map(entry=>entry.video.id);[ids[index],ids[index+offset]]=[ids[index+offset],ids[index]];await api(path+'/order','PUT',{videoIds:ids});updated();})}>{offset<0?'Move up':'Move down'}</button>)}
            <button type="button" className="button subtle" onClick={() => setWatching(item.video)}>Preview</button>
            <button type="button" className="button subtle" onClick={() => { setReplacement(item); setStatus(item.status === 'rejected' ? 'approved' : item.status); }}>Replace</button>
            <button type="button" className="button subtle" disabled={action.pending} onClick={() => action.run(async () => {
              await api(path + '/' + item.video.id, 'DELETE'); setNotice('Video assignment removed.'); updated();
            })}>Remove assignment</button>
          </div>
        </div>)}
      </>}
    </section>
    <RecommendedVideos path={path.replace(/videos$/, 'recommendations')} admin onSelectOfficial={append}/>
    {watching && <Dialog title="Preview assigned video" onClose={() => setWatching(null)}>
      <VideoWatch video={watching} related={entries.map(item => item.video)} onSelect={setWatching} onBack={() => setWatching(null)}
        backLabel="Back to management"/>
    </Dialog>}
  </>;
}
