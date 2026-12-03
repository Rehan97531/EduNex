import { useState } from 'react';
import { Hand, MicOff } from 'lucide-react';
import { Chat, ChatToggle, DisconnectButton, GridLayout, LayoutContextProvider, LiveKitRoom, ParticipantTile,
  RoomAudioRenderer, StartAudio, TrackToggle, useConnectionState, useCreateLayoutContext, useIsRecording,
  useLocalParticipant, useParticipantAttributes, useParticipants, useTracks } from '@livekit/components-react';
import { ConnectionState, DisconnectReason, Track } from 'livekit-client';
import '@livekit/components-styles';
import { api, ErrorLine, useAction } from '../../common';

const handAttribute = 'edunex.raiseHand';

function Participant({ participant, hostId, instructor, onMute, pending }) {
  const { identity, name } = participant;
  const { attributes } = useParticipantAttributes({ participant });
  return <li>
    <span className="live-participant-name">{name || 'Participant'} {identity === hostId && <small>Instructor</small>}
      {attributes?.[handAttribute] === 'true' && <span className="live-raised"><Hand size={17} aria-hidden="true"/> Hand raised</span>}
    </span>
    {instructor && identity !== hostId && <button className="button subtle" type="button" disabled={pending}
      onClick={() => onMute(identity)} aria-label={'Mute ' + (name || 'participant')}><MicOff size={16} aria-hidden="true"/> Mute</button>}
  </li>;
}

function ClassroomControls({ instructor, hostId, path }) {
  const connection = useConnectionState();
  const isRecording = useIsRecording();
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const { attributes } = useParticipantAttributes({ participant: localParticipant });
  const action = useAction();
  const [roster, setRoster] = useState(false);
  const connected = connection === ConnectionState.Connected;
  const raised = attributes?.[handAttribute] === 'true';
  const connectionLabel = connected ? 'Connected' : connection === ConnectionState.Disconnected ? 'Disconnected' :
    connection === ConnectionState.Reconnecting || connection === ConnectionState.SignalReconnecting ? 'Reconnecting' : 'Connecting';
  return <div className="live-room-tools">
    {isRecording && <p className="notice live-recording" role="status">This classroom is being recorded.</p>}
    <div className="live-actions">
      <span className="live-connection" role="status">{connectionLabel}</span>
      <button className="button subtle" type="button" disabled={action.pending || !connected} aria-pressed={raised}
        onClick={() => action.run(() => localParticipant.setAttributes({ [handAttribute]: raised ? '' : 'true' }))}>
        <Hand size={17} aria-hidden="true"/> {raised ? 'Lower hand' : 'Raise hand'}
      </button>
      <button className="button subtle" type="button" aria-expanded={roster} aria-controls="live-room-participants"
        onClick={() => setRoster(!roster)}>Participants ({participants.length})</button>
    </div>
    <ErrorLine>{action.error}</ErrorLine>
    <ul className="live-participants" id="live-room-participants" hidden={!roster}>
      {participants.map(person => <Participant key={person.identity} participant={person} hostId={hostId} instructor={instructor}
        pending={action.pending} onMute={participantId => action.run(() => api(path + '/mute', 'POST', { participantId }))}/>)}
    </ul>
  </div>;
}

function Conference({ hostId, onDeviceError }) {
  const layout = useCreateLayoutContext();
  const [chat, setChat] = useState(false);
  const connected = useConnectionState() === ConnectionState.Connected;
  const cameras = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }]);
  const shares = useTracks([Track.Source.ScreenShare]);
  const host = cameras.find(camera => camera.participant.identity === hostId);
  const learners = cameras.filter(camera => camera.participant.identity !== hostId);
  const share = shares.find(track => track.participant.identity === hostId) || shares[0];
  const canShare = typeof navigator.mediaDevices?.getDisplayMedia === 'function';

  return <LayoutContextProvider value={layout} onWidgetChange={state => setChat(state.showChat)}>
    <div className="live-conference">
      <div className="live-video-layout">
        <div className="live-main-video">
          {share ? <ParticipantTile trackRef={share}/> : host ? <ParticipantTile trackRef={host}/> :
            <p className="live-video-placeholder">Waiting for the instructor to join.</p>}
        </div>
        {learners.length > 0 && <div className="live-learner-grid"><GridLayout tracks={learners}><ParticipantTile/></GridLayout></div>}
        <div className="lk-control-bar live-media-bar" aria-label="Media controls" role="group">
          <TrackToggle source={Track.Source.Microphone} aria-label="Microphone" disabled={!connected} onDeviceError={onDeviceError}/>
          <TrackToggle source={Track.Source.Camera} aria-label="Camera" disabled={!connected} onDeviceError={onDeviceError}/>
          {canShare && <TrackToggle source={Track.Source.ScreenShare} aria-label="Share screen" disabled={!connected} onDeviceError={onDeviceError}/>}
          <ChatToggle className="lk-chat-toggle" aria-label="Live chat">Chat</ChatToggle>
          <DisconnectButton className="lk-disconnect-button">Leave</DisconnectButton>
          <StartAudio label="Enable audio"/>
        </div>
      </div>
      <Chat style={{ display: chat ? 'grid' : 'none' }}/>
    </div>
    <RoomAudioRenderer/>
  </LayoutContextProvider>;
}

export function ClassroomRoom({ grant, instructor, hostId, path, onError, onLeave }) {
  const [mediaError, setMediaError] = useState('');
  return <section className="surface live-stage" aria-label="Live video classroom">
    <p className="live-media-tip">Camera and microphone start off. Use the controls to turn them on.</p>
    <ErrorLine>{mediaError}</ErrorLine>
    <LiveKitRoom token={grant.token} serverUrl={grant.serverUrl} connect audio={false} video={false} data-lk-theme="default"
      onConnected={() => onError('')}
      onError={() => onError('Unable to connect to the classroom. Check your connection and join again.')}
      onMediaDeviceFailure={() => setMediaError('Camera or microphone could not be opened. Check your browser permissions and device settings.')}
      onDisconnected={reason => {
        if (reason === DisconnectReason.CLIENT_INITIATED) onError('You left the classroom. You can rejoin while it is live.');
        else if (reason === DisconnectReason.ROOM_DELETED) onError('The instructor ended the classroom.');
        else if (reason !== undefined) onError('The connection was interrupted. You can rejoin while the class is live.');
        onLeave();
      }}>
      <ClassroomControls instructor={instructor} hostId={hostId} path={path}/>
      <Conference hostId={hostId} onDeviceError={() => setMediaError("Could not start this device or screen share. Check your browser permissions and try again.")}/>
    </LiveKitRoom>
  </section>;
}
