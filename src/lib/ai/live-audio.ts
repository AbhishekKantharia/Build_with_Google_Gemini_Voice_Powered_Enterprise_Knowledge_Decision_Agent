// Browser audio helpers for Gemini Live (PCM16 16kHz input, PCM16 24kHz output)

export function floatTo16BitPCM(float32: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export async function playPcm16Base64(
  base64: string,
  audioContext: AudioContext,
  nextStartTimeRef: { current: number },
  activeSources: Set<AudioBufferSourceNode>,
  sampleRate = 24000,
) {
  const ab = base64ToArrayBuffer(base64);
  const pcm16 = new Int16Array(ab);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768;
  const audioBuffer = audioContext.createBuffer(1, float32.length, sampleRate);
  audioBuffer.copyToChannel(float32, 0);
  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  const start = Math.max(nextStartTimeRef.current, audioContext.currentTime);
  source.start(start);
  nextStartTimeRef.current = start + audioBuffer.duration;
  activeSources.add(source);
  source.onended = () => activeSources.delete(source);
}

export function stopActiveAudio(activeSources: Set<AudioBufferSourceNode>, nextStartTimeRef: { current: number }, audioContext?: AudioContext) {
  for (const s of activeSources) {
    try { s.stop(); } catch {}
  }
  activeSources.clear();
  if (audioContext) nextStartTimeRef.current = audioContext.currentTime;
}
