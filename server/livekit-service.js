import { AccessToken, EgressClient, RoomServiceClient, WebhookReceiver } from 'livekit-server-sdk';
import { assert } from './db.js';

export function liveKitAddress() {
  try {
    const address = new URL(process.env.LIVEKIT_URL);
    const secure = ['wss:', 'https:'].includes(address.protocol);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(address.hostname);
    if (!secure && !(process.env.NODE_ENV !== 'production' && local && ['ws:', 'http:'].includes(address.protocol))) return null;
    if (address.username || address.password || address.pathname !== '/' || address.search || address.hash) return null;
    return {
      serverUrl: (secure ? 'wss://' : 'ws://') + address.host,
      serviceUrl: (secure ? 'https://' : 'http://') + address.host,
    };
  } catch { return null; }
}

export function liveKitConnectSources() {
  const address = liveKitAddress();
  if (!address) return [];
  const cloudDomain = ['livekit.cloud', 'livekit.run'].find(domain =>
    new URL(address.serverUrl).hostname.endsWith('.' + domain));
  return [address.serverUrl, address.serviceUrl, ...(cloudDomain ? ['https://*.' + cloudDomain, 'wss://*.' + cloudDomain] : [])];
}

let localLiveKitReady = false;
export const setLocalLiveKitReady = ready => { localLiveKitReady = ready; };
const managesLiveKitLocally = () => Boolean(process.env.LIVEKIT_LOCAL_EXECUTABLE && !['production', 'test'].includes(process.env.NODE_ENV));

export const liveKitConfigured = () => Boolean(liveKitAddress() && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET &&
  (!managesLiveKitLocally() || localLiveKitReady));

export function liveKit() {
  const address = liveKitAddress();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  assert(liveKitConfigured(), 503, 'LiveKit is unavailable. Check the classroom service and try again.');
  return {
    ...address, key, secret,
    rooms: new RoomServiceClient(address.serviceUrl, key, secret, { requestTimeout: 8 }),
    egress: new EgressClient(address.serviceUrl, key, secret, { requestTimeout: 12 }),
    receiver: new WebhookReceiver(key, secret),
  };
}

export async function roomToken(service, room, user) {
  const token = new AccessToken(service.key, service.secret, { identity: user._id, name: user.name, ttl: 60 });
  token.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true, canUpdateOwnMetadata: true });
  return { token: await token.toJwt(), serverUrl: service.serverUrl };
}
