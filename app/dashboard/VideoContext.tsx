'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface VideoContextType {
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  toggleMute: () => void;
  lastActiveVideoId: string | null;
  setLastActiveVideoId: (id: string | null) => void;
}

const VideoContext = createContext<VideoContextType | undefined>(undefined);

export function VideoProvider({ children }: { children: React.ReactNode }) {
  // REGLA DE ORO DEL AUDIO:
  // La app SIEMPRE arranca en silencio. El sonido solo se activa si el
  // usuario toca el altavoz en ESTA sesión. No se persiste entre sesiones.
  const [isMuted, setIsMutedState] = useState(true);
  // Stored in ref so scrolling across videos NEVER triggers a context re-render
  // of every FeedPost on the page (was the #1 cause of mobile scroll jank).
  const lastActiveVideoIdRef = useRef<string | null>(null);

  useEffect(() => {
    const stopAllMedia = () => {
      document.querySelectorAll('audio, video').forEach((el) => {
        try {
          (el as HTMLMediaElement).pause();
        } catch {
          /* noop */
        }
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopAllMedia();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', stopAllMedia);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', stopAllMedia);
    };
  }, []);

  const handleSetMuted = useCallback((muted: boolean) => {
    setIsMutedState(muted);
    if (muted && typeof document !== 'undefined') {
      document.querySelectorAll('audio').forEach((el) => {
        try {
          (el as HTMLAudioElement).pause();
        } catch {
          /* noop */
        }
      });
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev;
      if (next && typeof document !== 'undefined') {
        document.querySelectorAll('audio').forEach((el) => {
          try {
            (el as HTMLAudioElement).pause();
          } catch {
            /* noop */
          }
        });
      }
      return next;
    });
  }, []);

  const setLastActiveVideoId = useCallback((id: string | null) => {
    lastActiveVideoIdRef.current = id;
  }, []);

  const value = useMemo<VideoContextType>(
    () => ({
      isMuted,
      setIsMuted: handleSetMuted,
      toggleMute,
      get lastActiveVideoId() {
        return lastActiveVideoIdRef.current;
      },
      setLastActiveVideoId,
    }),
    [isMuted, handleSetMuted, toggleMute, setLastActiveVideoId]
  );

  return <VideoContext.Provider value={value}>{children}</VideoContext.Provider>;
}

export function useVideo() {
  const context = useContext(VideoContext);
  if (context === undefined) {
    throw new Error('useVideo must be used within a VideoProvider');
  }
  return context;
}
