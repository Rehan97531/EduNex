import { randomUUID } from 'node:crypto';
import { liveKitConfigured } from './livekit-service.js';

const jitsiOrigin = 'https://meet.jit.si';

export function classroomProvider() {
  return process.env.LIVE_CLASS_PROVIDER ||
    (['production', 'test'].includes(process.env.NODE_ENV) ? 'livekit' : 'jitsi');
}

export function providerFor(record) {
  return record.provider || 'livekit';
}

export function classroomProviderReady(provider = classroomProvider()) {
  if (provider === 'jitsi') return process.env.NODE_ENV !== 'production';
  return provider === 'livekit' && classroomProvider() === 'livekit' && liveKitConfigured();
}

export function createMeeting() {
  const provider = classroomProvider();
  return provider === 'jitsi' ? { provider, jitsiRoom: 'EduNex-' + randomUUID() } : { provider };
}

export function jitsiMeetingUrl(record) {
  return providerFor(record) === 'jitsi' && /^EduNex-[a-f0-9-]{36}$/.test(record.jitsiRoom || '')
    ? jitsiOrigin + '/' + record.jitsiRoom : null;
}
