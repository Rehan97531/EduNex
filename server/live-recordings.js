import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { EgressStatus, EncodedFileOutput, EncodedFileType, S3Upload } from 'livekit-server-sdk';
import { assert, db, id, now, throttle } from './db.js';
import { liveKit } from './livekit-service.js';

export function recordingPolicy() {
  const { LIVEKIT_RECORDING_BUCKET: bucket, LIVEKIT_RECORDING_REGION: region,
    LIVEKIT_RECORDING_ACCESS_KEY_ID: accessKeyId, LIVEKIT_RECORDING_SECRET_ACCESS_KEY: secretAccessKey,
    LIVEKIT_RECORDING_ENDPOINT: endpoint } = process.env;
  if (!bucket || !region || !accessKeyId || !secretAccessKey) return null;
  return { bucket, region, accessKeyId, secretAccessKey, endpoint };
}

const classes = () => db('liveClasses');

export function registerRecordingRoutes(router, { access, currentRoom, host, classUser }) {
  router.post('/live-classes/:classId/recording', host, async (req, res) => {
    await throttle('class-record:' + req.user._id, 12, 60000);
    const record = await currentRoom(req);
    const policy = recordingPolicy();
    assert(policy, 503, 'Classroom recording is disabled.');
    const { egress } = liveKit();
    const key = 'edunex-live/' + record._id + '/' + id() + '.mp4';
    const claimed = await classes().updateOne({ _id: record._id, status: 'live',
      $or: [{ recording: { $exists: false } }, { 'recording.state': 'failed' }] },
    { $set: { recording: { state: 'starting', key, requestedAt: now() } } });
    assert(claimed.modifiedCount, 409, 'This class already has a recording.');
    try {
      const response = await egress.startRoomCompositeEgress(record.roomName, new EncodedFileOutput({
        fileType: EncodedFileType.MP4, filepath: key,
        output: { case: 's3', value: new S3Upload({
          bucket: policy.bucket, region: policy.region, accessKey: policy.accessKeyId, secret: policy.secretAccessKey,
          ...(policy.endpoint && { endpoint: policy.endpoint, forcePathStyle: true }),
        }) },
      }));
      await classes().updateOne({ _id: record._id, 'recording.key': key },
        { $set: { 'recording.egressId': response.egressId } });
      const active = await classes().updateOne({ _id: record._id, 'recording.key': key, 'recording.state': 'starting' },
        { $set: { 'recording.state': 'recording' } });
      await recordEgressResult(response);
      res.json({ state: active.modifiedCount ? 'recording' : (await classes().findOne({ _id: record._id })).recording.state });
    } catch (error) {
      await classes().updateOne({ _id: record._id, 'recording.key': key, 'recording.egressId': { $exists: false } },
        { $set: { 'recording.state': 'failed' } });
      console.error('LiveKit Egress start failed:', error.name);
      assert(false, 502, 'The recording service could not start. Try again.');
    }
  });

  router.post('/live-classes/:classId/recording/stop', host, async (req, res) => {
    const record = await access(req);
    assert(record.recording?.state === 'recording', 409, 'This class has no active recording.');
    const { egress } = liveKit();
    const result = await egress.stopEgress(record.recording.egressId);
    await classes().updateOne({ _id: record._id, 'recording.state': 'recording', 'recording.egressId': result.egressId },
      { $set: { 'recording.state': 'processing' } });
    await recordEgressResult(result);
    res.json({ state: 'processing' });
  });

  router.get('/live-classes/:classId/recording', classUser, async (req, res) => {
    const record = await access(req);
    const policy = recordingPolicy();
    assert(record.status === 'completed' && record.recording?.state === 'ready' && policy, 404, 'This recording is unavailable.');
    const client = new S3Client({ region: policy.region, credentials: { accessKeyId: policy.accessKeyId, secretAccessKey: policy.secretAccessKey },
      ...(policy.endpoint && { endpoint: policy.endpoint, forcePathStyle: true }) });
    try {
      const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: policy.bucket, Key: record.recording.key }), { expiresIn: 60 });
      res.json({ url });
    } finally { client.destroy(); }
  });
}

export async function recordEgressResult(info) {
  if (!info?.egressId || ![EgressStatus.EGRESS_COMPLETE, EgressStatus.EGRESS_FAILED,
    EgressStatus.EGRESS_ABORTED, EgressStatus.EGRESS_LIMIT_REACHED].includes(info.status)) return;
  await classes().updateOne({ roomName: info.roomName, 'recording.egressId': info.egressId }, {
    $set: { 'recording.state': info.status === EgressStatus.EGRESS_COMPLETE && info.fileResults.length ? 'ready' : 'failed',
      'recording.finishedAt': now() },
  });
}

export async function reconcileRecordings() {
  if (!recordingPolicy()) return;
  const stalled = await classes().find({ 'recording.state': 'starting',
    'recording.requestedAt': { $lt: new Date(Date.now() - 120000) },
  }).limit(10).toArray();
  const pending = await classes().find({ status: 'completed', 'recording.state': { $in: ['recording', 'processing'] } }).limit(10).toArray();
  if (!stalled.length && !pending.length) return;
  const { egress } = liveKit();
  for (const record of stalled) {
    const entries = await egress.listEgress({ roomName: record.roomName });
    const recorded = entries.find(e => e.request.case === 'roomComposite' &&
      e.request.value.fileOutputs.some(file => file.filepath === record.recording.key));
    const update = await classes().updateOne({ _id: record._id, 'recording.state': 'starting', 'recording.key': record.recording.key },
      { $set: recorded ? { 'recording.state': 'recording', 'recording.egressId': recorded.egressId } : { 'recording.state': 'failed' } });
    if (recorded && update.modifiedCount) await recordEgressResult(recorded);
  }
  for (const record of pending) {
    const [info] = await egress.listEgress({ egressId: record.recording.egressId });
    if (info) await recordEgressResult(info);
  }
}
