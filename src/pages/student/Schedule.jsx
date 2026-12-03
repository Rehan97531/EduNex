import { useState } from 'react';
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { Dialog } from '../../components/common/Dialog';
import { eventTypes, fromLocalDate, localDate, offsetDate } from '../../data/workspace';

const views = ['Month', 'Week', 'Day'];
const headings = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function calendarDays(anchor, view) {
  if (view === 'Day') return [anchor];
  const start = view === 'Month' ? new Date(anchor.getFullYear(), anchor.getMonth(), 1) : anchor;
  const monday = offsetDate(start, -((start.getDay() + 6) % 7));
  const count = view === 'Month' ? 42 : 7;
  return Array.from({ length: count }, (_, i) => offsetDate(monday, i));
}
export function Schedule() {
  const { user, workspace, updateWorkspace } = useApp();
  const instructor = user.role === 'instructor';
  const courses = useLoad(instructor ? '/studio' : '/me/learning');
  const action = useAction();
  const [view, setView] = useState('Month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState(localDate);
  const [detail, setDetail] = useState(null);
  const [creating, setCreating] = useState(false);
  const days = calendarDays(anchor, view);
  const start = localDate(days[0]);
  const end = localDate(days.at(-1));
  const events = useLoad('/course-events?from=' + start + '&to=' + end);
  if (!courses.data) return <Loading error={courses.error}/>;
  const courseById = new Map(courses.data.items.map(course => [course._id, course]));
  const timeline = [...(events.data || []), ...workspace.events, ...workspace.assignments.map(a => ({ ...a, type: 'assignment' }))].filter(event => courseById.has(event.courseId)).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const reminders = workspace.reminders[user._id] || {};
  const move = direction => {
    const next = view === 'Month' ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1) : offsetDate(anchor, (view === 'Week' ? 7 : 1) * direction);
    setAnchor(next);
    setSelected(localDate(next));
  };
  const label = view === 'Month' ? anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : view === 'Day' ? date(anchor) : date(days[0]) + ' – ' + date(days.at(-1));
  const eventsFor = day => timeline.filter(event => event.date === day);
  const upcoming = timeline.filter(event => event.date >= localDate()).slice(0, 6);
  const selectedList = eventsFor(selected);
  return <>
    <PageTitle title="Schedule" text="Plan study time around workshops, assessments, and course events.">{instructor && <button className="button primary" onClick={() => setCreating(true)}><Plus size={17}/> Add event</button>}</PageTitle>
    <p className="preview-note">New course events are shared with authorized learners. Previously saved browser events and personal reminders stay on this device.</p>
    {!events.data && <Loading error={events.error}/>}
    <div className="schedule-layout"><section className="surface panel calendar">
      <div className="section-heading calendar-toolbar"><div className="row-actions"><button className="icon-button" aria-label={'Previous ' + view.toLowerCase()} onClick={() => move(-1)}><ChevronLeft size={20}/></button><h2>{label}</h2><button className="icon-button" aria-label={'Next ' + view.toLowerCase()} onClick={() => move(1)}><ChevronRight size={20}/></button></div>
      <div className="row-actions"><button className="button subtle" onClick={() => { setAnchor(new Date()); setSelected(localDate()); }}>Today</button><div className="pills" aria-label="Calendar period">{views.map(mode => <button className={mode === view ? 'selected' : ''} aria-pressed={mode === view} key={mode} onClick={() => { setView(mode); setAnchor(fromLocalDate(selected)); }}>{mode}</button>)}</div></div></div>
      {view !== 'Day' && <div className="calendar-head">{headings.map(day => <span key={day}>{day}</span>)}</div>}
      {view === 'Day' ? <div className="calendar-day-list">{selectedList.length ? selectedList.map(item => <EventButton key={item.id} event={item} onClick={() => setDetail(item)}/>) : <p>No events scheduled for this day.</p>}</div> :
        <div className={'calendar-grid ' + view.toLowerCase()}>{days.map(day => {
          const key = localDate(day);
          const events = eventsFor(key);
          return <div key={key} className={'calendar-cell' + (selected === key ? ' chosen' : '') + (view === 'Month' && day.getMonth() !== anchor.getMonth() ? ' outside' : '')}>
            <button className="calendar-number" aria-label={date(day) + ', ' + events.length + ' events'} aria-current={key === localDate() ? 'date' : undefined} aria-pressed={selected === key} onClick={() => setSelected(key)}>{day.getDate()}{events.length > 0 && <i/>}</button>
            {events.slice(0, view === 'Week' ? 3 : 1).map(item => <EventButton key={item.id} event={item} onClick={() => setDetail(item)}/>)}
          </div>;
        })}</div>}
      {view !== 'Day' && <div className="calendar-day-list"><h3>{date(fromLocalDate(selected))}</h3>{selectedList.length ? selectedList.map(item => <EventButton key={item.id} event={item} onClick={() => setDetail(item)}/>) : <p>No events scheduled for this day.</p>}</div>}
    </section><section className="surface panel"><h2>Upcoming events</h2>{upcoming.length ? upcoming.map(item => <button key={item.id} className="event-row" onClick={() => setDetail(item)}><span className={'event-color ' + item.type}/><span><strong>{item.title}</strong><small>{date(fromLocalDate(item.date))} · {eventTypes[item.type]}</small></span>{reminders[item.id] && <Bell size={16}/>}</button>) : <Empty icon={CalendarDays}>No upcoming events for your courses.</Empty>}</section></div>
    {detail && <Dialog title={detail.title} onClose={() => setDetail(null)}><p>{courseById.get(detail.courseId)?.title} · {eventTypes[detail.type]}</p><p>{date(fromLocalDate(detail.date))}{detail.time && ' at ' + detail.time}</p><p className="preserve">{detail.details}</p><button className="button primary fit" onClick={() => action.run(() => updateWorkspace(old => ({ ...old, reminders: { ...old.reminders, [user._id]: { ...old.reminders[user._id], [detail.id]: reminders[detail.id] ? null : { title: detail.title, date: detail.date, time: detail.time } } } })))}><Bell size={17}/> {reminders[detail.id] ? 'Remove reminder' : 'Add in-app reminder'}</button><ErrorLine>{action.error}</ErrorLine></Dialog>}
    {creating && <Dialog title="Add course event" onClose={() => setCreating(false)}><form className="stack" onSubmit={e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.currentTarget));
      action.run(async () => { await api('/course-events', 'POST', data); events.reload(); setSelected(data.date); setAnchor(fromLocalDate(data.date)); setCreating(false); });
    }}><label>Course<select name="courseId" required defaultValue=""><option value="">Choose a course</option>{courses.data.items.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}</select></label>
      <label>Event type<select name="type">{Object.entries(eventTypes).filter(([key]) => key !== 'assignment').map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>
      <label>Title<input name="title" required maxLength={120}/></label><div className="field-grid"><label>Date<input name="date" type="date" required defaultValue={selected}/></label><label>Time<input name="time" type="time"/></label></div><label>Details<textarea name="details" maxLength={1000} required/></label><button className="button primary fit" disabled={action.pending}>Save event</button><ErrorLine>{action.error}</ErrorLine>
    </form></Dialog>}
  </>;
}
function EventButton({ event, onClick }) {
  return <button type="button" className={'calendar-event ' + event.type} onClick={onClick} title={event.title}><span>{event.time && event.time + ' '}{event.title}</span></button>;
}
