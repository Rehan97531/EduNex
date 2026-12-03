import { assert } from './db.js';

const streams = new Map();

export function classroomEvents(req, res) {
  const userId = req.user._id;
  const clients = streams.get(userId) || new Set();
  assert(clients.size < 6, 429, 'Too many open classroom pages.');
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  clients.add(res);
  streams.set(userId, clients);
  const heartbeat = setInterval(() => { if (!res.writableNeedDrain) res.write(': keepalive\n\n'); }, 20000);
  const renew = setTimeout(() => res.end(), 300000);
  res.once('close', () => {
    clearInterval(heartbeat);
    clearTimeout(renew);
    clients.delete(res);
    if (!clients.size) streams.delete(userId);
  });
  res.write('retry: 3000\n\n');
}

export function sendClassroomChange(userId) {
  for (const stream of streams.get(userId) || []) {
    if (!stream.writableNeedDrain) stream.write('event: classroom-change\ndata: refresh\n\n');
  }
}

export function classroomHasListeners() {
  return streams.size > 0;
}
