import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import net from 'node:net';
import mongoose from 'mongoose';

const namePattern = /^edunex_test_[a-f0-9]{32}$/;
export async function createIsolatedMongo() {
  const root = await mkdtemp(join(tmpdir(), 'edunex-p1b-'));
  const data = join(root, 'data'); await mkdir(data);
  const port = await new Promise((resolve, reject) => {
    const server = net.createServer(); server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { const p = server.address().port; server.close(e => e ? reject(e) : resolve(p)); });
  });
  const name = 'edunex_test_' + randomUUID().replaceAll('-', ''), runId = randomUUID();
  const executable = 'C:/Program Files/MongoDB/Server/9.0/bin/mongod.exe';
  const child = spawn(executable, ['--dbpath', data, '--bind_ip', '127.0.0.1', '--port', String(port),
    '--wiredTigerCacheSizeGB', '0.25', '--logpath', join(root, 'mongo.log')],
  { windowsHide: true, stdio: 'ignore' });
  let spawnError; child.once('error', e => { spawnError = e; });
  const uri = 'mongodb://127.0.0.1:' + port + '/' + name;
  const connection = new mongoose.Mongoose().createConnection();
  let ready = false;
  try {
    for (let i = 0; i < 60; i++) {
      if (spawnError || child.exitCode !== null) throw spawnError || new Error('Owned Mongo process stopped.');
      try { await connection.openUri(uri, { serverSelectionTimeoutMS: 300 }); ready = true; break; }
      catch { await new Promise(r => setTimeout(r, 100)); }
    }
    if (!ready) throw new Error('Owned Mongo server was unavailable.');
    if (!namePattern.test(name) || connection.name !== name || connection.host !== '127.0.0.1'
      || connection.port !== port) throw new Error('Unsafe isolated Mongo destination.');
    if ((await connection.db.listCollections({}, { nameOnly: true }).toArray()).length)
      throw new Error('Generated test target already exists; no cleanup authorized.');
    await connection.db.collection('p1bRunOwnership').insertOne({ _id: runId, name, port });
    await writeFile(join(root,'ownership.json'),JSON.stringify({name,runId,port,pid:child.pid}), 'utf8');
  } catch (error) {
    await connection.close().catch(() => {}); child.kill();
    throw new Error('Isolated Mongo setup failed: ' + error.message);
  }
  let closed = false;
  return Object.freeze({
    connection, uri, name, root, runId,
    async close() {
      if (closed) return;
      if (!namePattern.test(name) || connection.name !== name || connection.db.databaseName !== name
        || connection.host !== '127.0.0.1' || connection.port !== port)
        throw new Error('Cleanup refused: exact owned test DB target mismatch.');
      const marker = await connection.db.collection('p1bRunOwnership').findOne({ _id: runId, name, port });
      if (!marker) throw new Error('Cleanup refused: exact owned test DB/marker mismatch.');
      await connection.dropDatabase();
      await writeFile(join(root,'cleanup.json'),JSON.stringify({dropped:name,runId}), 'utf8');
      await connection.close();
      child.kill(); closed = true;
      // Retain the owned log/data directory for review; never delete existing/raw LMS data.
      return { dropped: name, root };
    },
  });
}
