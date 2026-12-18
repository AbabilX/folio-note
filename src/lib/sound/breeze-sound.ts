type WebkitAudioWindow = typeof globalThis & { webkitAudioContext?: typeof AudioContext };

const BREEZE_SECONDS = 1.05;
const CLOSE_DELAY_MS = 1200;
const PEAK_GAIN = 0.12;
const MID_GAIN = 0.068;

function audioContextCtor(): typeof AudioContext | null {
  if (typeof globalThis === "undefined") return null;
  const target = globalThis as WebkitAudioWindow;
  return target.AudioContext ?? target.webkitAudioContext ?? null;
}

function fillPinkChannel(data: Float32Array) {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.16;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, sample));
  }
}

export function playBreezeSound(): () => void {
  const Ctor = audioContextCtor();
  if (!Ctor) return () => undefined;

  let context: AudioContext;
  try {
    context = new Ctor();
  } catch {
    return () => undefined;
  }

  let closed = false;
  const closeSoon = (delayMs: number) => {
    window.setTimeout(() => {
      if (closed) return;
      closed = true;
      void context.close().catch(() => undefined);
    }, delayMs);
  };

  try {
    const length = Math.floor(context.sampleRate * BREEZE_SECONDS);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    fillPinkChannel(buffer.getChannelData(0));
    fillPinkChannel(buffer.getChannelData(1));

    const source = context.createBufferSource();
    source.buffer = buffer;

    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.4;

    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 1350;

    const gain = context.createGain();
    const now = context.currentTime;

    band.frequency.setValueAtTime(240, now);
    band.frequency.exponentialRampToValueAtTime(720, now + 0.36);
    band.frequency.exponentialRampToValueAtTime(310, now + BREEZE_SECONDS);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, now + 0.28);
    gain.gain.exponentialRampToValueAtTime(MID_GAIN, now + 0.62);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + BREEZE_SECONDS);

    source.connect(band);
    band.connect(low);
    low.connect(gain);
    gain.connect(context.destination);

    void context.resume().catch(() => undefined);
    source.start(now);
    source.stop(now + BREEZE_SECONDS + 0.04);
    closeSoon(CLOSE_DELAY_MS);

    return () => {
      if (closed) return;
      try {
        const stopAt = context.currentTime;
        gain.gain.cancelScheduledValues(stopAt);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), stopAt);
        gain.gain.exponentialRampToValueAtTime(0.0001, stopAt + 0.14);
        source.stop(stopAt + 0.16);
      } catch {
        undefined;
      }
      closeSoon(220);
    };
  } catch {
    closeSoon(0);
    return () => undefined;
  }
}
