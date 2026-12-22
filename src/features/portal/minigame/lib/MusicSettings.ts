import { getAudioMutedSetting } from "lib/utils/hooks/useIsAudioMuted";

/**
 * Mutes the background music only. Sound effects keep the game's own
 * `settings.audioMuted` setting (see useIsAudioMuted).
 */
const MUSIC_MUTED_LOCAL_STORAGE_KEY = "settings.portalMusicMuted";

const save = (value: boolean) => {
  try {
    localStorage.setItem(MUSIC_MUTED_LOCAL_STORAGE_KEY, String(value));
  } catch {
    // storage unavailable: the choice lasts until the page reloads
  }
};

const readMuted = (): boolean => {
  try {
    const saved = localStorage.getItem(MUSIC_MUTED_LOCAL_STORAGE_KEY);
    if (saved !== null) return saved === "true";

    // One button used to mute everything: whoever had it off keeps the music
    // off. Saved right away, so muting only the effects later never mutes music.
    const muted = getAudioMutedSetting();
    save(muted);
    return muted;
  } catch {
    return false;
  }
};

let muted = readMuted();
const listeners = new Set<() => void>();

export const getMusicMuted = () => muted;

export const setMusicMuted = (next: boolean) => {
  if (next === muted) return;
  muted = next;
  save(next);
  listeners.forEach((listener) => listener());
};

/** For useSyncExternalStore and the scene */
export const subscribeMusicMuted = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
