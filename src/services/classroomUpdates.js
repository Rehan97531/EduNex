import { inDemoWorkspace } from '../utils/routes.js';
const subscribers = new Set();
let events;

export function watchClassroomUpdates(callback) {
  if (inDemoWorkspace()) return () => {};
  if (typeof EventSource === 'undefined') return () => {};
  subscribers.add(callback);
  if (!events) {
    events = new EventSource('/api/live-classes/events');
    const refresh = () => { for (const subscriber of subscribers) subscriber(); };
    events.addEventListener('classroom-change', refresh);
    events.addEventListener('open', refresh);
  }
  return () => {
    subscribers.delete(callback);
    if (!subscribers.size) {
      events.close();
      events = undefined;
    }
  };
}
