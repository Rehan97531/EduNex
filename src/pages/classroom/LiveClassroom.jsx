import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Radio, Video } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Empty, ErrorLine, Loading, PageTitle, api, useAction } from '../../common';
import { Dialog } from '../../components/common/Dialog';
import { useApp } from '../../context/AppContext';
import { dateTime, JitsiJoin, JitsiNotice, livePath, LiveStatus, startRestriction, useLiveStatus } from './LiveClasses';
const ClassroomRoom = lazy(() => import('./ClassroomRoom').then(({ ClassroomRoom }) => ({ default: ClassroomRoom })));

function Attendance({ records, instructor }) {
  return <section className="surface panel live-attendance">
    <h2>{instructor ? 'Attendance' : 'Your attendance'}</h2>
    {records.length ? <div className="live-table"><table><thead><tr><th scope="col">Participant</th><th scope="col">First joined</th><th scope="col">Last left</th><th scope="col">Time in class</th></tr></thead>
      <tbody>{records.map(row => <tr key={row._id}><th scope="row">{row.name}</th><td>{dateTime(row.joinedAt)}</td>
        <td>{row.connected ? 'Connected' : row.leftAt ? dateTime(row.leftAt) : '—'}</td>
        <td>{Math.floor(row.durationSeconds / 60)} min {Math.floor(row.durationSeconds % 60)} sec</td></tr>)}</tbody></table></div> :
      <Empty icon={Video}>Attendance appears after participants join the room.</Empty>}
  </section>;
}

export function LiveClassroom() {
  const { id } = useParams();
  const path = livePath + '/' + id;
  const location = useLocation();
  const navigate = useNavigate();
  const consumedJoin = useRef();
  const { data: record, error, reload, currentTime } = useLiveStatus(path);
  const instructor = useApp().user.role === 'instructor';
  const action = useAction();
  const [grant, setGrant] = useState(null);
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [recordingUrl, setRecordingUrl] = useState('');
  useEffect(() => { setGrant(null); setRecordingUrl(''); setMessage(''); }, [id]);
  useEffect(() => { if (record && record.status !== 'live') setGrant(null); }, [record?.status]);

  const join = () => action.run(async () => {
    setMessage('');
    setGrant({ ...(await api(path + '/token', 'POST')), id });
    reload();
  });
  const start = () => action.run(async () => {
    if (record.provider === 'jitsi') {
      await api(path + '/start', 'POST', { meetingStarted: true });
      setConfirm(null);
      reload();
      return;
    }
    await api(path + '/start', 'POST');
    reload();
    setGrant({ ...(await api(path + '/token', 'POST')), id });
  });
  const recording = command => action.run(async () => {
    await api(path + (command === 'record' ? '/recording' : '/recording/stop'), 'POST');
    setConfirm(null);
    setMessage(command === 'record' ? 'Recording requested. Participants will see a recording notice.' : 'Recording is being processed.');
    reload();
  });
  const end = () => action.run(async () => {
    const result = await api(path + '/end', 'POST');
    setGrant(null); setConfirm(null);
    setMessage(record.provider === 'jitsi' ? 'Class marked completed in EduNex.' : result.closing ? 'The class has ended. The media room is still closing.' : 'Class ended. Attendance is available below.');
    reload();
  });

  useEffect(() => {
    if (!location.state?.joinClass || record?.provider === 'jitsi' || record?.status !== 'live' || consumedJoin.current === location.key) return;
    consumedJoin.current = location.key;
    navigate(location.pathname, { replace: true, state: null });
    join();
  }, [location, record?.status, navigate]);

  if (!record) return <div className="live-workspace"><Link className="button subtle" to={livePath}><ArrowLeft size={17}/> All live classes</Link><Loading error={error}/></div>;
  const isLive = record.status === 'live';
  const jitsi = record.provider === 'jitsi';
  const startBlocked = instructor && record.status === 'scheduled' && startRestriction(record, record, currentTime);
  const recordingInProgress = ['starting', 'recording'].includes(record.recording);
  return <div className="live-workspace">
    <Link className="button subtle live-back" to={livePath}><ArrowLeft size={17}/> All live classes</Link>
    <PageTitle label={record.courseTitle} title={record.title} text={record.instructorName + ' · ' + dateTime(record.startsAt) + ' · ' + record.durationMinutes + ' min'}>
      <LiveStatus value={record.status}/>
    </PageTitle>
    <ErrorLine>{error || action.error}</ErrorLine>
    {jitsi && <JitsiNotice/>}
    {isLive && record.liveConfirmedByInstructor && <p>Live status confirmed by the instructor.</p>}
    {message && <p className="notice" role="status">{message}</p>}
    {recordingInProgress && !grant && <div className="notice live-recording" role="status"><Radio size={18}/> This classroom is recording or preparing to record.</div>}
    {record.recording === 'failed' && instructor && <p className="notice" role="status">The recording could not be saved.</p>}
    {startBlocked && <p id="class-start-window" className="notice" role="status">{startBlocked}</p>}
    {record.description && <p className="live-description">{record.description}</p>}
    {record.startedAt && record.endedAt && <p>Class duration: {Math.floor(record.durationSeconds / 60)} min {record.durationSeconds % 60} sec. Ended {dateTime(record.endedAt)}.</p>}
    <div className="live-actions live-room-actions">
      {record.meetingUrl && <JitsiJoin url={record.meetingUrl} instructor={instructor}/>}
      {record.status === 'scheduled' && instructor && <button className="button primary" disabled={action.pending || Boolean(startBlocked)} aria-describedby={startBlocked ? 'class-start-window' : undefined} onClick={jitsi ? () => { action.clearError(); setConfirm('start-jitsi'); } : start}>{jitsi ? 'Confirm class is live' : 'Start live class'}</button>}
      {isLive && !jitsi && !grant && <button className="button primary" disabled={action.pending} onClick={join}>{action.pending ? 'Connecting…' : 'Join live class'}</button>}
      {isLive && instructor && <>
        {!jitsi && record.recordingEnabled && (!record.recording || record.recording === 'failed') &&
          <button className="button subtle" onClick={() => { action.clearError(); setConfirm('record'); }}>Start recording</button>}
        {record.recording === 'recording' && <button className="button subtle" disabled={action.pending} onClick={() => recording('stop')}>Stop recording</button>}
        <button className="button subtle" onClick={() => { action.clearError(); setConfirm('end'); }}>{jitsi ? 'Mark completed' : 'End class for everyone'}</button>
      </>}
      {record.recording === 'ready' && record.status === 'completed' && (recordingUrl ?
        <a className="button primary" href={recordingUrl} target="_blank" rel="noreferrer" onClick={() => setRecordingUrl('')}>Play recording</a> :
        <button className="button subtle" disabled={action.pending} onClick={() => action.run(async () => {
          setRecordingUrl((await api(path + '/recording')).url);
        })}>Get recording link</button>)}
    </div>
    {isLive && grant?.id === id && <Suspense fallback={<p role="status">Loading classroom controls…</p>}><ClassroomRoom key={grant.token} grant={grant} instructor={instructor}
      hostId={record.instructorId} path={path} onError={setMessage} onLeave={() => { setGrant(null); reload(); }}/></Suspense>}
    {!jitsi && <Attendance records={record.attendance} instructor={instructor}/>}
    {confirm && <Dialog title={confirm === 'start-jitsi' ? 'Is the Jitsi class live?' : confirm === 'record' ? 'Start recording this class?' : jitsi ? 'Mark the class completed?' : 'End this class for everyone?'} onClose={() => setConfirm(null)}>
      <p>{confirm === 'start-jitsi' ? 'Confirm only after you have signed in and joined the meeting in the Jitsi tab.' :
        confirm === 'record' ? 'Tell participants before recording. The saved recording will be available to enrolled students.' :
        jitsi ? 'End the meeting in Jitsi first. This action only updates the class status in EduNex.' :
        'All participants will be disconnected. EduNex will save the attendance record.'}</p>
      <ErrorLine>{action.error}</ErrorLine>
      <div className="live-actions"><button type="button" className="button subtle" onClick={() => setConfirm(null)}>Go back</button>
        <button type="button" className="button primary" disabled={action.pending} onClick={confirm === 'start-jitsi' ? start : confirm === 'record' ? () => recording('record') : end}>
          {action.pending ? 'Working…' : confirm === 'start-jitsi' ? 'Confirm live' : confirm === 'record' ? 'Confirm recording' : jitsi ? 'Mark completed' : 'End class'}</button></div>
    </Dialog>}
  </div>;
}
