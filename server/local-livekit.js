import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { RoomServiceClient } from 'livekit-server-sdk';
import { liveKitAddress, setLocalLiveKitReady } from './livekit-service.js';

export function startLocalLiveKit(apiPort) {
  const executable = process.env.LIVEKIT_LOCAL_EXECUTABLE;
  if (!executable || ['production', 'test'].includes(process.env.NODE_ENV)) return () => {};

  const address = liveKitAddress();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  const port = Number(address && /^ws:\/\/127\.0\.0\.1:(\d+)$/.exec(address.serverUrl)?.[1]);
  if (!Number.isInteger(port) || port < 1024 || port > 65533 || !key || !secret) {
    console.error('Local LiveKit requires a loopback WebSocket URL, API key and secret.');
    return () => {};
  }

  let child, stopping = false;
  const rooms = new RoomServiceClient(address.serviceUrl, key, secret, { requestTimeout: 1 });
  const stop = () => {
    stopping = true;
    process.off('exit', stop);
    setLocalLiveKitReady(false);
    child?.kill();
  };
  process.once('exit', stop);

  const authenticate = async () => {
    try { await rooms.listRooms(); return true; } catch { return false; }
  };

  async function launch() {
    if (await authenticate()) {
      if (!stopping) setLocalLiveKitReady(true);
      return;
    }
    if (stopping) return;
    const config = {
      port, rtc: { tcp_port: port + 1, udp_port: port + 2, use_external_ip: false, enable_loopback_candidate: true },
      room: { auto_create: false }, keys: { [key]: secret }, logging: { level: 'warn' },
      webhook: { api_key: key, urls: ['http://127.0.0.1:' + apiPort + '/api/webhooks/livekit'] },
    };
    child = spawn(executable, ['--bind', '127.0.0.1', '--node-ip', '127.0.0.1'], {
      env: { ...process.env, LIVEKIT_CONFIG: JSON.stringify(config) },
      stdio: 'inherit', windowsHide: true,
    });
    let stopped = false;
    const unavailable = () => { stopped = true; setLocalLiveKitReady(false); };
    child.once('error', unavailable);
    child.once('exit', unavailable);
    for (let attempt = 0; attempt < 20 && !stopping && !stopped; attempt++) {
      if (await authenticate()) {
        if (!stopped && !stopping) {
          setLocalLiveKitReady(true);
          console.log('Local LiveKit is ready at ' + address.serverUrl);
        }
        return;
      }
      await wait(250);
    }
    if (!stopping) console.error('Local LiveKit did not start. Check its executable, credentials and local ports.');
  }
  launch().catch(error => console.error('Local LiveKit startup failed:', error.name));
  return stop;
}
