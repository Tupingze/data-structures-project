/**
 * Pluggable Face-Only WebRTC Avatar bridge (default provider: Simli).
 * Zero npm dependencies; loads simli-client@3 dynamically on demand.
 * Always falls back cleanly to pure audio when unconfigured or unreachable.
 */

export function downsampleToPcm16(float32Input, inputSampleRate, targetSampleRate = 16000) {
  if (!float32Input || !float32Input.length || !Number.isFinite(inputSampleRate) || inputSampleRate <= 0) {
    return new Uint8Array(0);
  }
  const srcRate = Number(inputSampleRate);
  const dstRate = Math.max(1, Number(targetSampleRate) || 16000);
  let samples;
  if (srcRate === dstRate) {
    samples = float32Input;
  } else {
    const ratio = srcRate / dstRate;
    const outLength = Math.max(1, Math.round(float32Input.length / ratio));
    samples = new Float32Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const srcPos = i * ratio;
      const idx = Math.floor(srcPos);
      const frac = srcPos - idx;
      const s0 = float32Input[Math.min(idx, float32Input.length - 1)] || 0;
      const s1 = float32Input[Math.min(idx + 1, float32Input.length - 1)] || s0;
      samples[i] = s0 + (s1 - s0) * frac;
    }
  }
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] || 0));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, Math.max(-32768, Math.min(32767, int16)), true);
  }
  return new Uint8Array(buffer);
}

export async function defaultLoadSimliSdk() {
  return import('https://cdn.jsdelivr.net/npm/simli-client@3/+esm');
}

function resolveSimliClientClass(mod) {
  if (typeof mod === 'function') return mod;
  if (typeof mod?.SimliClient === 'function') return mod.SimliClient;
  if (typeof mod?.default?.SimliClient === 'function') return mod.default.SimliClient;
  if (typeof mod?.default === 'function') return mod.default;
  return null;
}

export class AvatarBridge {
  constructor({
    requestToken,
    loadSdk = defaultLoadSimliSdk,
    onStatus = () => {},
    onError = () => {},
    onMuteRemote = () => {},
    timeoutMs = 18000,
  } = {}) {
    this.requestToken = requestToken;
    this.loadSdk = loadSdk;
    this.onStatus = onStatus;
    this.onError = onError;
    this.onMuteRemote = onMuteRemote;
    this.timeoutMs = Math.max(100, Number(timeoutMs) || 18000);
    this.client = null;
    this.videoEl = null;
    this.audioEl = null;
    this.status = 'idle';
    this.connected = false;
    this.generation = 0;
    this.pendingStream = null;
    this.audioCtx = null;
    this.sourceNode = null;
    this.processorNode = null;
    this.gainNode = null;
  }

  emitStatus(next) {
    this.status = next;
    try { this.onStatus(next); } catch {}
  }

  teardownAudioGraph() {
    try {
      if (this.processorNode) {
        this.processorNode.onaudioprocess = null;
        this.processorNode.disconnect();
      }
    } catch {}
    try { this.sourceNode?.disconnect(); } catch {}
    try { this.gainNode?.disconnect(); } catch {}
    if (this.audioCtx) {
      try { this.audioCtx.close?.(); } catch {}
    }
    this.processorNode = null;
    this.sourceNode = null;
    this.gainNode = null;
    this.audioCtx = null;
  }

  teardownClient() {
    const c = this.client;
    this.client = null;
    this.connected = false;
    this.teardownAudioGraph();
    if (c) {
      try { c.stop?.(); } catch {}
      try { c.close?.(); } catch {}
    }
  }

  fallback(message) {
    this.generation++;
    this.teardownClient();
    try { this.onMuteRemote(false); } catch {}
    this.emitStatus('fallback');
    if (message) {
      try { this.onError(message); } catch {}
    }
  }

  async connect({ videoEl, audioEl, faceId = '' } = {}) {
    if (typeof this.requestToken !== 'function') {
      this.fallback('尚未設定擬真視訊憑證取得函式，已切換回純語音模式。');
      return false;
    }
    this.teardownClient();
    const gen = ++this.generation;
    const isValid = () => gen === this.generation;
    this.videoEl = videoEl || null;
    this.audioEl = audioEl || null;
    this.emitStatus('connecting');

    let timer = null;
    try {
      const tokenPromise = (async () => {
        const tokenData = await this.requestToken(faceId ? { faceId } : {});
        if (!tokenData?.sessionToken) throw new Error('後端未回傳有效的視訊連線憑證。');
        const mod = await this.loadSdk();
        const SimliClient = resolveSimliClientClass(mod);
        if (!SimliClient) throw new Error('無法載入擬真視訊 SDK。');
        if (!isValid()) return false;

        let client;
        if (typeof SimliClient.prototype?.Initialize === 'function') {
          client = new SimliClient();
          client.Initialize({
            apiKey: '',
            session_token: tokenData.sessionToken,
            faceID: tokenData.faceId || faceId || '',
            handleSilence: true,
            maxSessionLength: 600,
            maxIdleTime: 180,
            videoRef: this.videoEl,
            audioRef: this.audioEl,
          });
        } else {
          client = mod?.LogLevel?.INFO !== undefined
            ? new SimliClient(tokenData.sessionToken, this.videoEl, this.audioEl, null, mod.LogLevel.INFO, 'livekit', 'websockets', 'wss://api.simli.ai', 3000)
            : new SimliClient(tokenData.sessionToken, this.videoEl, this.audioEl, null);
        }
        this.client = client;

        if (typeof client.on === 'function') {
          client.on('error', (err) => {
            if (!isValid()) return;
            this.fallback(err?.message || '擬真視訊連線中斷，已自動切換回純語音模式。');
          });
          client.on('failed', () => {
            if (!isValid()) return;
            this.fallback('擬真視訊串流建立失敗，已自動切換回純語音模式。');
          });
          client.on('stop', () => {
            if (!isValid() || !this.connected) return;
            this.fallback('擬真視訊已結束，已切換回純語音模式。');
          });
        }

        if (typeof client.start === 'function') {
          await client.start();
        }
        if (!isValid()) {
          try { client.close?.(); } catch {}
          return false;
        }
        this.connected = true;
        try { this.onMuteRemote(true); } catch {}
        if (this.pendingStream) this.attachRemoteStream(this.pendingStream);
        this.emitStatus('connected');
        return true;
      })();

      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('擬真視訊連線逾時，已自動切換回純語音模式。')), this.timeoutMs);
      });
      return await Promise.race([tokenPromise, timeoutPromise]);
    } catch (error) {
      if (isValid()) {
        this.fallback(error?.message || '無法啟動擬真視訊，已自動切換回純語音模式。');
      }
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  attachRemoteStream(mediaStream) {
    this.pendingStream = mediaStream || null;
    this.teardownAudioGraph();
    if (!mediaStream || !this.connected || !this.client) return false;
    const AudioCtx = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AudioCtx) return false;
    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(mediaStream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      processor.onaudioprocess = (event) => {
        if (!this.connected || !this.client) return;
        const channel = event?.inputBuffer?.getChannelData?.(0);
        if (!channel?.length) return;
        const pcm = downsampleToPcm16(channel, ctx.sampleRate || 48000, 16000);
        if (pcm.length) {
          try { this.client.sendAudioData?.(pcm); } catch {}
        }
      };
      source.connect(processor);
      processor.connect(gain);
      gain.connect(ctx.destination);
      this.audioCtx = ctx;
      this.sourceNode = source;
      this.processorNode = processor;
      this.gainNode = gain;
      return true;
    } catch {
      this.teardownAudioGraph();
      return false;
    }
  }

  async close() {
    this.generation++;
    const videoEl = this.videoEl;
    const audioEl = this.audioEl;
    this.teardownClient();
    this.pendingStream = null;
    this.videoEl = null;
    this.audioEl = null;
    try { if (videoEl) videoEl.srcObject = null; } catch {}
    try { if (audioEl) audioEl.srcObject = null; } catch {}
    try { this.onMuteRemote(false); } catch {}
    if (this.status !== 'idle') this.emitStatus('idle');
  }
}
