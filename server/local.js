import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createConnection } from 'node:net';
import { resolve, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

function mongoExecutable() {
  if (process.env.EDUNEX_MONGOD) return process.env.EDUNEX_MONGOD;
  if (process.platform === 'win32') {
    const roots = [process.env.ProgramFiles, 'C:\\Program Files'].filter(Boolean);
    for (const root of new Set(roots)) {
      const folder = join(root, 'MongoDB', 'Server');
      if (!existsSync(folder)) continue;
      const versions = readdirSync(folder).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const version of versions) {
        const exe = join(folder, version, 'bin', 'mongod.exe');
        if (existsSync(exe)) return exe;
      }
    }
  }
  return 'mongod';
}

const host = '127.0.0.1';
const localPort = Number(process.env.EDUNEX_MONGO_PORT || 47318);
const socketOpen = () => new Promise(resolve => {
  const connection = createConnection({ host, port: localPort });
  const finish = open => { connection.destroy(); resolve(open); };
  connection.once('connect', () => finish(true));
  connection.once('error', () => finish(false));
  connection.setTimeout(500, () => finish(false));
});
let mongo, app, databaseStarted = false, closing = false;
async function shutdown(code) {
  if (closing) return;
  closing = true;
  app?.kill();
  if (databaseStarted && mongo?.exitCode === null) {
    const { default: mongoose } = await import('mongoose');
    try {
      await mongoose.connect('mongodb://' + host + ':' + localPort + '/admin', { serverSelectionTimeoutMS: 1800 });
      await mongoose.connection.db.command({ shutdown: 1, timeoutSecs: 1 });
    } catch {
      // MongoDB closes the connection as part of shutdown.
    } finally { await mongoose.disconnect(); }
  }
  if (mongo?.exitCode === null) mongo.kill();
  process.exitCode = code;
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void shutdown(0); });

try {
  if (!Number.isInteger(localPort) || localPort < 1024 || localPort > 65535) throw new Error('EDUNEX_MONGO_PORT must be a valid local port.');
  if (await socketOpen()) throw new Error('MongoDB preview port is in use. Close the other preview or set EDUNEX_MONGO_PORT.');
  const data = resolve(process.env.EDUNEX_DATA_DIR || '.edunex-data');
  mkdirSync(data, { recursive: true });
  let error;
  mongo = spawn(mongoExecutable(), ['--dbpath', data, '--bind_ip', host, '--port', String(localPort), '--wiredTigerCacheSizeGB', '0.25', '--logpath', join(data, 'mongodb.log')], { stdio: 'ignore', windowsHide: true });
  mongo.once('error', e => { error = e; });
  for (let attempt = 0; attempt < 50 && !closing; attempt++) {
    if (error || mongo.exitCode !== null) throw new Error(error?.code === 'ENOENT' ? 'Install MongoDB Community Server or set EDUNEX_MONGOD to its executable.' : 'MongoDB could not start. Check .edunex-data/mongodb.log.');
    if (await socketOpen()) { databaseStarted = true; break; }
    await wait(200);
  }
  if (!closing) {
    if (!databaseStarted) throw new Error('MongoDB startup timed out. Check .edunex-data/mongodb.log.');
    const env = { ...process.env, MONGO_URL: 'mongodb://' + host + ':' + localPort + '/edunex', DEMO_MODE: 'true', NODE_ENV: 'development' };
    const args = ['--env-file-if-exists=.env'];
    const seed = spawnSync(process.execPath, [...args, 'server/seed.js'], { env, stdio: 'inherit', windowsHide: true });
    if (seed.status !== 0) throw new Error('EduNex could not seed its local database.');
    app = spawn(process.execPath, ['--watch', ...args, 'server/dev.js'], { env, stdio: 'inherit', windowsHide: true });
    app.once('error', error => { console.error(error.message); void shutdown(1); });
    app.once('exit', code => { void shutdown(code ?? 0); });
    mongo.once('exit', () => { if (!closing) { console.error('Local MongoDB stopped unexpectedly.'); void shutdown(1); } });
  }
} catch (error) {
  console.error(error.message);
  await shutdown(1);
}
