"use client";

// hooks/useSound.ts
//
// PRELOADS A SOUND (only while `enabled`, default yes) AND GIVES BACK A FUNCTION THAT PLAYS IT.
// Browsers refuse to play sound on a page the person has not yet touched (after a reload, say). So the first click or key press on the page "unlocks" the sound silently, and if a sound is still refused, `onBlocked` is called so the screen can say what to do (the new-incident alert shows a corner message: click anywhere on the page once).
import { useCallback, useEffect, useRef } from "react";

export default function useSound(soundUrl: string, options: { onBlocked?: () => void; enabled?: boolean } = {}): () => void {
  const enabled = options.enabled ?? true;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onBlocked = useRef(options.onBlocked);
  onBlocked.current = options.onBlocked;

  useEffect(() => {
    if (!enabled) return; // my rule, 2026-12-23: the file is downloaded only for the person who can hear it (a visitor on the sign-in page, or a requestor, never needs the 37 KB sound)
    const audio = new Audio(soundUrl);
    audio.preload = "auto";
    audioRef.current = audio;

    // The silent unlock on the first touch of the page.
    const unlock = () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      audio.muted = true;
      audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
        })
        .catch(() => {
          audio.muted = false;
        });
    };
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);

    return () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      audio.src = "";
      audioRef.current = null;
    };
  }, [soundUrl, enabled]);

  return useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = false;
    audio.currentTime = 0; // rewind to the start
    audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotAllowedError") onBlocked.current?.();
      else console.error("Error playing sound:", error);
    });
  }, []);
}
