export const AUDIO_STOP_EVENT = 'samjho-audio-stop';

// Stub hook for the cheque audio player (added in a later task). Any playing
// clip registers a stop handler via onAudioStop; language switching calls
// stopPlayingAudio before the strings swap.
export function stopPlayingAudio(): void {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(new CustomEvent(AUDIO_STOP_EVENT));
}

export function onAudioStop(handler: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  document.addEventListener(AUDIO_STOP_EVENT, handler);
  return () => document.removeEventListener(AUDIO_STOP_EVENT, handler);
}
