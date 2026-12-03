import { app } from '../server/app.js';
import { connect } from '../server/db.js';

const routeParameter = '__edunex_path';
let databaseReady;

if (process.env.VERCEL === '1') app.set('trust proxy', 1);

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function connectForRequest() {
  if (!databaseReady) {
    databaseReady = connect().catch(error => {
      databaseReady = undefined;
      throw error;
    });
  }
  return databaseReady;
}

export default async function handler(req, res) {
  const [path, query] = req.url.split(/\?(.*)/s);
  const params = new URLSearchParams(query);
  const routes = params.getAll(routeParameter);
  const rewritten = path === '/api/index' || path === '/api/index.js';
  const route = rewritten && routes.length === 1 ? routes[0] : null;
  if (rewritten && (route === null || /[?#\\\u0000-\u0020\u007f]/.test(route))) {
    return sendJson(res, 404, { error: 'This endpoint does not exist.' });
  }
  if (!rewritten && path !== '/api' && !path.startsWith('/api/')) {
    return sendJson(res, 404, { error: 'This endpoint does not exist.' });
  }
  params.delete(routeParameter);
  const search = params.toString();
  req.url = (rewritten ? '/api/' + route : path) + (search ? '?' + search : '');

  if (!process.env.APP_URL?.startsWith('https://') || !process.env.MONGO_URL?.trim()) {
    console.error('EduNex API requires APP_URL and MONGO_URL.');
    return sendJson(res, 503, { error: 'The EduNex API is not configured for this deployment.' });
  }
  try {
    await connectForRequest();
  } catch (error) {
    const message = typeof error.message === 'string' ? error.message : '';
    const category = /bad auth|authentication failed|auth failed/i.test(message) || error.code === 18
      ? 'authentication'
      : /not authorized|requires authentication|unauthorized/i.test(message) || error.code === 13
        ? 'permissions'
        : error.name === 'MongooseServerSelectionError' ? 'server-selection'
          : error.name === 'MongoParseError' ? 'connection-string' : 'other';
    const code = Number.isInteger(error.code) ? error.code : null;
    console.error('EduNex database initialization failed:', JSON.stringify({ category, code }));
    return sendJson(res, 503, { error: 'The EduNex database is temporarily unavailable.' });
  }
  return app(req, res);
}
