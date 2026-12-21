import test from 'node:test';
import assert from 'node:assert/strict';
import { downsampleToPcm16, AvatarBridge } from '../dist/avatar.js';

test('downsampleToPcm16 converts 48kHz float32 to clamped 16kHz signed little-endian PCM16', () => {
  const input = new Float32Array([0, 0.5, 1.5, -1.5, -0.5, 0]);
  const pcm = downsampleToPcm16(input, 48000, 16000);
  assert.ok(pcm instanceof Uint8Array);
  assert.equal(pcm.byteLength, 2 * 2); // 6 / (48000/16000) = 2 samples * 2 bytes
  const view = new DataView(pcm.buffer);
  assert.equal(view.getInt16(0, true), 0);
  assert.equal(view.getInt16(2, true), -32768);

  const exact = downsampleToPcm16(new Float32Array([1.2, -1.2, 0.5]), 16000, 16000);
  assert.equal(exact.byteLength, 6);
  const v2 = new DataView(exact.buffer);
  assert.equal(v2.getInt16(0, true), 32767);
  assert.equal(v2.getInt16(2, true), -32768);
  assert.ok(v2.getInt16(4, true) > 16000 && v2.getInt16(4, true) < 16500);

  assert.equal(downsampleToPcm16(new Float32Array([]), 48000, 16000).byteLength, 0);
  assert.equal(downsampleToPcm16(null, 48000, 16000).byteLength, 0);
});

test('AvatarBridge connects via v3 SimliClient, mutes remote audio only while active, and unmutes cleanly on close', async () => {
  const events = [];
  const mutedCalls = [];
  const statuses = [];
  const listeners = new Map();
  let stopped = 0, closed = 0;

  class FakeSimliClient {
    constructor(token, videoEl, audioEl, iceServers) {
      events.push({ type: 'ctor', token, hasVideo: Boolean(videoEl), hasAudio: Boolean(audioEl), iceServers });
    }
    on(event, fn) { listeners.set(event, fn); }
    async start() { events.push({ type: 'start' }); }
    stop() { stopped++; }
    close() { closed++; }
    sendAudioData(chunk) { events.push({ type: 'audio', len: chunk.byteLength }); }
  }

  const videoEl = { srcObject: {} };
  const audioEl = { srcObject: {} };
  const bridge = new AvatarBridge({
    requestToken: async () => ({ sessionToken: 'tok-123', faceId: 'face-1' }),
    loadSdk: async () => ({ SimliClient: FakeSimliClient }),
    onStatus: s => statuses.push(s),
    onMuteRemote: m => mutedCalls.push(m),
  });

  const ok = await bridge.connect({ videoEl, audioEl });
  assert.equal(ok, true);
  assert.equal(bridge.connected, true);
  assert.deepEqual(statuses, ['connecting', 'connected']);
  assert.deepEqual(mutedCalls, [true]);
  assert.equal(events[0].token, 'tok-123');
  assert.equal(events[0].hasVideo, true);

  await bridge.close();
  assert.equal(bridge.connected, false);
  assert.equal(stopped, 1);
  assert.equal(closed, 1);
  assert.equal(videoEl.srcObject, null);
  assert.equal(audioEl.srcObject, null);
  assert.deepEqual(mutedCalls, [true, false]);
  assert.equal(statuses.at(-1), 'idle');
});

test('AvatarBridge falls back cleanly and never leaves remote audio muted on error or timeout', async () => {
  const errors = [];
  const mutedCalls = [];
  const statuses = [];

  const failing = new AvatarBridge({
    requestToken: async () => { throw new Error('token failed'); },
    loadSdk: async () => ({}),
    onStatus: s => statuses.push(s),
    onError: e => errors.push(e),
    onMuteRemote: m => mutedCalls.push(m),
  });
  assert.equal(await failing.connect({ videoEl: {}, audioEl: {} }), false);
  assert.equal(statuses.at(-1), 'fallback');
  assert.equal(mutedCalls.at(-1), false);
  assert.equal(errors[0], 'token failed');

  const timeoutErrors = [];
  const timeoutMuted = [];
  const slow = new AvatarBridge({
    requestToken: () => new Promise(() => {}),
    loadSdk: async () => ({}),
    onError: e => timeoutErrors.push(e),
    onMuteRemote: m => timeoutMuted.push(m),
    timeoutMs: 120,
  });
  assert.equal(await slow.connect({ videoEl: {}, audioEl: {} }), false);
  assert.equal(timeoutMuted.at(-1), false);
  assert.match(timeoutErrors[0], /逾時/);
});

test('AvatarBridge falls back cleanly when an active Simli client emits error', async () => {
  const listeners = new Map();
  const mutedCalls = [];
  const errors = [];
  class FakeClient {
    on(event, fn) { listeners.set(event, fn); }
    async start() {}
    close() {}
  }
  const bridge = new AvatarBridge({
    requestToken: async () => ({ sessionToken: 'tok-ok', faceId: 'face-1' }),
    loadSdk: async () => ({ SimliClient: FakeClient }),
    onError: e => errors.push(e),
    onMuteRemote: m => mutedCalls.push(m),
  });
  assert.equal(await bridge.connect({ videoEl: {}, audioEl: {} }), true);
  assert.deepEqual(mutedCalls, [true]);
  listeners.get('error')?.(new Error('webrtc dropped'));
  assert.equal(bridge.connected, false);
  assert.equal(bridge.status, 'fallback');
  assert.deepEqual(mutedCalls, [true, false]);
  assert.equal(errors[0], 'webrtc dropped');
});
