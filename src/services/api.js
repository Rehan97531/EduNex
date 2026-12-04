import { inDemoWorkspace } from '../utils/routes.js';
export const apiUrl = path => (inDemoWorkspace() ? '/api/demo-student/workspace' : '/api') + path;
import {courseWritePath,notifyCourseChange} from './courseUpdates.js';
export async function api(path, method = 'GET', body, signal) {
  const response = await fetch(apiUrl(path), {
    method, signal,
    ...(method === 'GET' && {cache:'no-store'}),
    ...(method !== 'GET' && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The service is unavailable. Try again.'),{status:response.status,code:data.code,retryAt:data.retryAt});
  if(courseWritePath(path,method))notifyCourseChange();
  return data;
}
