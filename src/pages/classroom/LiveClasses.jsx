import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, Plus, Video } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { watchClassroomUpdates } from '../../services/classroomUpdates';
import { Empty, ErrorLine, Loading, PageTitle, api, useAction, useLoad } from '../../common';
import { Dialog } from '../../components/common/Dialog';
import { useApp } from '../../context/AppContext';
import './classroom.css';

export const livePath = '/live-classes';
export const dateTime = date => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
const states = { scheduled: 'Scheduled', live: 'Live now', completed: 'Completed', cancelled: 'Cancelled', expired: 'Expired' };

export function useLiveStatus(path) {
  const result = useLoad(path, { retainOnNetworkError: true });
  const { data, reload } = result;
  const [, redraw] = useState(0);
  const clock = useMemo(() => ({ time: data?.serverTime ?? Date.now(), measuredAt: performance.now() }), [data]);
  const currentTime = clock.time + performance.now() - clock.measuredAt;
  const records = data?.classes || (data ? [data] : []);
  const nextBoundary = records.reduce((soonest, record) => {
    for (const value of [record.earliestStartAt, record.closesAt]) {
      const timestamp = Date.parse(value);
      if (timestamp > currentTime) soonest = Math.min(soonest, timestamp);
    }
    return soonest;
  }, Infinity);
  useEffect(() => {
    if (!Number.isFinite(nextBoundary)) return;
    const remaining = nextBoundary - (clock.time + performance.now() - clock.measuredAt);
    const timer = setTimeout(() => redraw(tick => tick + 1), Math.min(2147483647, Math.max(0, remaining) + 25));
    return () => clearTimeout(timer);
  }, [nextBoundary, clock]);
  useEffect(() => {
    const refresh = () => { if (!document.hidden) reload(); };
    const unsubscribe = watchClassroomUpdates(reload);
    const timer = setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => { unsubscribe(); clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [reload]);
  const currentRecord = record => {
    if (!(Date.parse(record.closesAt) <= currentTime)) return record;
    return { ...record, status: record.status === 'live' ? 'completed' : 'expired', meetingUrl: null };
  };
  const currentData = data?.classes ? { ...data, classes: records.map(currentRecord) } : data && currentRecord(data);
  return { ...result, data: currentData, currentTime };
}

export function startRestriction(record, access, currentTime) {
  if (!access.canStart) return 'An active instructor subscription is required.';
  if (record.provider === 'jitsi' && !record.meetingUrl) return 'This Jitsi meeting is unavailable.';
  if (record.provider !== 'jitsi' && !access.roomServiceReady) return access.provider === 'jitsi'
    ? 'Edit and save this class to create a Jitsi link.' : 'LiveKit is unavailable. Check the classroom service and try again.';
  if (!record.earliestStartAt) return 'This class is starting.';
  if (currentTime < Date.parse(record.earliestStartAt)) return 'You can start this class at ' + dateTime(record.earliestStartAt) + '.';
  if (currentTime >= Date.parse(record.latestStartAt)) return 'The start window closed. Schedule a new class.';
  return '';
}

export function LiveStatus({ value }) {
  return <span className={'live-status live-status--' + value} role="status"><i aria-hidden="true"/>{states[value]}</span>;
}

export function JitsiJoin({ url, instructor = false }) {
  return <a className="button primary" href={url} target="_blank" rel="noopener noreferrer">
    {instructor ? 'Open Jitsi meeting' : 'Join live class'} <ArrowUpRight size={15} aria-hidden="true"/>
  </a>;
}

export function JitsiNotice() {
  return <p className="notice" role="note"><strong>Development only · Public Jitsi.</strong> The instructor signs in to start the room.
    On mobile, choose Continue on the web if offered. Keep the link private and use the Jitsi lobby to control entry.
    EduNex cannot verify room activity or attendance automatically.</p>;
}

function localInput(value) {
  const date = value ? new Date(value) : new Date(Date.now() + 3600000);
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function ScheduleForm({ courses, record, onClose, onSaved }) {
  const action = useAction();
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    action.run(async () => {
      const date = new Date(fields.get('startsAt'));
      if (!Number.isFinite(+date) || +date <= Date.now()) throw new Error('Choose a start time in the future.');
      await api(record ? livePath + '/' + record.id : livePath, record ? 'PATCH' : 'POST', {
        courseId: fields.get('courseId') || record?.courseId, title: fields.get('title'), description: fields.get('description'),
        startsAt: date.toISOString(), durationMinutes: Number(fields.get('durationMinutes')),
        participantLimit: Number(fields.get('participantLimit')),
      });
      onSaved(record ? 'Class updated.' : 'Class scheduled.');
      onClose();
    });
  }
  return <Dialog title={record ? 'Edit scheduled class' : 'Schedule a live class'} onClose={onClose}>
    <form className="stack live-form" onSubmit={submit}>
      {record ? <p><strong>Course</strong><br/>{record.courseTitle}</p> :
        <label>Published course<select name="courseId" required defaultValue=""><option value="" disabled>Choose a course</option>
          {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>}
      <label>Class title<input name="title" required maxLength={160} defaultValue={record?.title}/></label>
      <label>Description<textarea name="description" rows={3} maxLength={2000} defaultValue={record?.description}/></label>
      <label>Start date and time ({Intl.DateTimeFormat().resolvedOptions().timeZone})<input required type="datetime-local" min={localInput(new Date())} name="startsAt" defaultValue={localInput(record?.startsAt)}/></label>
      <div className="live-form-grid">
        <label>Duration (minutes)<input name="durationMinutes" required type="number" min="15" max="240" defaultValue={record?.durationMinutes ?? 60}/></label>
        <label>Participants (including you)<input name="participantLimit" required type="number" min="2" max="100" defaultValue={record?.participantLimit ?? 30}/></label>
      </div>
      <ErrorLine>{action.error}</ErrorLine>
      <div className="live-actions"><button type="button" className="button subtle" onClick={onClose}>Back</button>
        <button className="button primary" disabled={action.pending}>{action.pending ? 'Saving…' : record ? 'Save changes' : 'Schedule class'}</button></div>
    </form>
  </Dialog>;
}

export function LiveClasses() {
  const instructor = useApp().user.role === 'instructor';
  const navigate = useNavigate();
  const { data, error, reload, currentTime } = useLiveStatus(livePath);
  const action = useAction();
  const [edit, setEdit] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [message, setMessage] = useState('');
  const [starting, setStarting] = useState(null);
  const sections = [
    { label: 'Live now', statuses: ['live'], empty: 'No classes are live right now.' },
    { label: 'Upcoming classes', statuses: ['scheduled'], empty: 'No upcoming classes are scheduled.' },
    { label: 'Previous classes', statuses: ['completed', 'cancelled', 'expired'], empty: 'There are no previous classes yet.' },
  ];
  function updated(text) { setMessage(text); reload(); }
  function start(record) {
    setStarting(record.id);
    action.run(async () => {
      try {
        await api(livePath + '/' + record.id + '/start', 'POST');
        navigate(livePath + '/' + record.id, { state: { joinClass: true } });
      } finally {
        setStarting(null);
        reload();
      }
    });
  }
  return <div className="live-workspace">
    <PageTitle label="EduNex Classroom" title={instructor ? 'Live Classroom' : 'Live Classes'} text={instructor ?
      'Schedule classes for your published courses and see who attended.' : 'Join live sessions for your enrolled courses and review your attendance.'}>
      {instructor && <button type="button" className="button primary" disabled={!data?.courses.length} onClick={() => setEdit({})}><Plus size={18}/> Schedule class</button>}
    </PageTitle>
    <ErrorLine>{error || action.error}</ErrorLine>
    {message && <p className="notice" role="status">{message}</p>}
    {!data ? !error && <Loading/> : <>
      {instructor && !data.courses.length && <p className="notice">Publish a course before scheduling a class. <Link to="/studio">Open My Courses</Link></p>}
      {data.provider === 'jitsi' && <JitsiNotice/>}
      {instructor && !data.liveEmailEnabled && <p className="notice">{data.provider === 'jitsi' ? 'Configure SMTP to email scheduled Jitsi invitations.' : 'Live Now alerts appear in EduNex. Email links for mobile require a public HTTPS EduNex address, a public LiveKit server, and SMTP.'}</p>}
      {instructor && !data.canStart && <p className="notice">An active, verified instructor subscription is required to start a class.</p>}
      {sections.map(({ label, statuses, empty }) => {
        const cards = data.classes.filter(record => statuses.includes(record.status));
        return <section key={label} className="live-list"><h2>{label}</h2>{cards.length ?
          <div className="live-card-grid">{cards.map(record => {
            const scheduledHost = instructor && record.status === 'scheduled';
            const jitsi = record.provider === 'jitsi';
            const restriction = scheduledHost && !jitsi && startRestriction(record, data, currentTime);
            return <article className="surface panel live-class-card" key={record.id}>
            <div className="live-card-top"><span className="mini-icon"><Video size={20} aria-hidden="true"/></span><LiveStatus value={record.status}/></div>
            {record.liveConfirmedByInstructor && record.status === 'live' && <p className="live-meta">Instructor confirmed</p>}
            <div><p className="live-course">{record.courseTitle}</p><h3>{record.title}</h3></div>
            <p className="live-meta"><CalendarDays size={17} aria-hidden="true"/>{dateTime(record.startsAt)} · {record.durationMinutes} min</p>
            <p className="live-meta">{record.instructorName}{record.recording === 'ready' && ' · Recording available'}</p>
            {restriction && <p className="live-meta" id={'start-window-' + record.id}>{restriction}</p>}
            <div className="live-actions">
              {record.meetingUrl && <JitsiJoin url={record.meetingUrl} instructor={instructor}/>}
              {scheduledHost && !jitsi && <button type="button" className="button primary" disabled={action.pending || Boolean(restriction)}
                aria-describedby={restriction ? 'start-window-' + record.id : undefined} onClick={() => start(record)}>
                {starting === record.id ? 'Starting…' : 'Start live class'}
              </button>}
              <Link className={'button ' + (!jitsi && record.status === 'live' ? 'primary' : 'subtle')} to={livePath + '/' + record.id}
                state={!jitsi && record.status === 'live' ? { joinClass: true } : null}>
                {!jitsi && record.status === 'live' ? (instructor ? 'Open classroom' : 'Join live class') : 'View details'} <ArrowUpRight size={15} aria-hidden="true"/>
              </Link>
              {scheduledHost && <>
                <button type="button" className="button subtle" onClick={() => setEdit(record)}>Edit class</button>
                <button type="button" className="button subtle" onClick={() => { action.clearError(); setCancel(record); }}>Cancel class</button>
              </>}
            </div>
          </article>;
          })}</div> : <Empty icon={CalendarDays}>{empty}</Empty>}</section>;
      })}
    </>}
    {edit && <ScheduleForm courses={data.courses} record={edit.id ? edit : null} onClose={() => setEdit(null)} onSaved={updated}/>}
    {cancel && <Dialog title="Cancel scheduled class?" onClose={() => setCancel(null)}>
      <p>Enrolled students will receive a cancellation notification for {cancel.title}.</p>
      <ErrorLine>{action.error}</ErrorLine>
      <div className="live-actions">
        <button className="button subtle" type="button" onClick={() => setCancel(null)}>Keep class</button>
        <button className="button primary" type="button" disabled={action.pending} onClick={() => action.run(async () => {
          await api(livePath + '/' + cancel.id + '/cancel', 'POST');
          setCancel(null); updated('Class cancelled.');
        })}>{action.pending ? 'Cancelling…' : 'Confirm cancellation'}</button>
      </div>
    </Dialog>}
  </div>;
}
