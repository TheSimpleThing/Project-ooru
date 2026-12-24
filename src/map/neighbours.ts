import * as T from 'three/webgpu';

// The frontage ends just beyond the outermost two compound walls.
export const streetEdge = 32;
export const pavement = 8.91;

// Short voiced pulse with a noisy attack and two resonances. Pitch drops
// as the dog closes its mouth. Build two variations once per audio context.
export function barkSamples(rate: number, pitch: number) {
  const samples = new Float32Array(Math.ceil(rate * 0.255));
  let phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const frequency = pitch * (1 + 0.46 * Math.sin(Math.min(1, t / 0.092) * Math.PI) - t * 1.67);
    phase += (frequency * 2 * Math.PI) / rate;
    const noise = Math.random() * 2 - 1;
    const pulse = phase + 0.18 * noise + 0.25 * Math.sin(phase * 0.48);
    let voice = 0;
    for (let h = 1; h <= 12; h++) {
      const f = frequency * h;
      const resonance =
        Math.exp(-(((f - 670) / 300) ** 2)) + 0.48 * Math.exp(-(((f - 1550) / 420) ** 2));
      voice += (Math.sin(pulse * h) * resonance) / Math.sqrt(h);
    }
    const shape = Math.min(1, t / 0.009) * Math.exp(-t * 12) * Math.min(1, (0.255 - t) * 32);
    samples[i] = shape * Math.tanh(voice + noise * (0.16 + 0.5 * Math.exp(-t * 66)));
  }
  return samples;
}

export function neighbourDog(block: T.Group, signal: AbortSignal) {
  const head = block.getObjectByName('Indie_head')!;
  const tail = block.getObjectByName('Indie_tail')!;
  const body = block.getObjectByName('Indie')!;
  const home = head.position.clone();
  const standing = body.position.y;
  let context: AudioContext | undefined;
  let sounds: AudioBuffer[] = [];
  function enable() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      const audio = context;
      sounds = [188, 216].map((pitch) => {
        const samples = barkSamples(audio.sampleRate, pitch);
        const sound = audio.createBuffer(1, samples.length, audio.sampleRate);
        sound.getChannelData(0).set(samples);
        return sound;
      });
    }
    if (context.state === 'suspended') void context.resume();
  }
  window.addEventListener('pointerdown', enable, { signal });
  window.addEventListener('keydown', enable, { signal });
  signal.addEventListener(
    'abort',
    () => {
      void context?.close();
    },
    { once: true },
  );
  let timer = 0,
    age = 1,
    time = 0,
    second = false;
  return (dt: number, afternoon: boolean, listener: T.Vector3) => {
    time += dt;
    age += dt;
    const dx = listener.x - home.x,
      dz = listener.z - home.z;
    const distance = Math.hypot(dx, dz);
    if (!afternoon || document.hidden) {
      timer = 0;
      second = false;
      age = 1;
    } else if ((timer -= dt) <= 0) {
      age = 0;
      if (context?.state === 'running' && distance < 17) {
        const source = context.createBufferSource();
        source.buffer = sounds[Number(second)];
        source.playbackRate.value = 0.94 + Math.random() * 0.12;
        const gain = context.createGain();
        gain.gain.value = 0.28 * (1 - T.MathUtils.smoothstep(distance, 2, 17));
        source.connect(gain).connect(context.destination);
        source.start();
      }
      timer = second ? 2.9 + Math.random() * 2.4 : 0.32 + Math.random() * 0.13;
      second = !second;
    }
    const bark = Math.sin(Math.PI * Math.min(1, age / 0.24));
    head.rotation.x = -0.38 * bark + 0.035 * Math.sin(time * 2);
    head.rotation.y =
      distance < 9 ? T.MathUtils.clamp(Math.atan2(dx, Math.max(0.2, dz)), -0.79, 0.79) : 0;
    body.position.y = standing + 0.029 * bark;
    head.position.y = home.y + 0.061 * bark;
    tail.rotation.y = 0.66 * Math.sin(time * (afternoon ? 12 : 5));
  };
}
