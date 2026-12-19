/**
 * Real-time Web Audio API waveform meter driven solely by an active MediaStream.
 * Shows flat idle bars when inactive; never fakes animated volume without live audio.
 */
export function createWaveformMeter(barCount = 24) {
  let ctx = null;
  let source = null;
  let analyser = null;
  let rafId = null;
  let container = null;
  let active = false;

  const setIdle = () => {
    if (!container) return;
    const bars = container.querySelectorAll('i');
    bars.forEach((bar) => {
      bar.style.height = '6px';
      bar.style.opacity = '0.35';
    });
  };

  function bind(el) {
    container = el;
    if (!active) setIdle();
  }

  function stop() {
    active = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    try { source?.disconnect(); } catch {}
    try { analyser?.disconnect(); } catch {}
    if (ctx) {
      try { ctx.close(); } catch {}
    }
    source = null;
    analyser = null;
    ctx = null;
    setIdle();
  }

  function start(stream, targetEl) {
    stop();
    if (targetEl) container = targetEl;
    if (!stream || typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      source = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      active = true;

      const tick = () => {
        if (!active || !analyser) return;
        analyser.getByteFrequencyData(data);
        if (container) {
          const bars = container.querySelectorAll('i');
          const len = bars.length || barCount;
          for (let i = 0; i < len; i++) {
            const bar = bars[i];
            if (!bar) continue;
            // Mirror energy gently from center outward for a balanced live presence.
            const dist = Math.abs(i - (len - 1) / 2) / ((len - 1) / 2);
            const binIdx = Math.min(data.length - 1, Math.floor(dist * (data.length * 0.65)));
            const norm = data[binIdx] / 255;
            const px = Math.round(6 + norm * 38);
            bar.style.height = `${px}px`;
            bar.style.opacity = norm > 0.04 ? String(Math.min(1, 0.45 + norm * 0.55)) : '0.35';
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return true;
    } catch {
      stop();
      return false;
    }
  }

  return { start, stop, bind, isActive: () => active };
}

export function renderWaveformBars(count = 24) {
  return Array.from({ length: count }, () => '<i></i>').join('');
}
