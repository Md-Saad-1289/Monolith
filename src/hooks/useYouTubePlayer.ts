import {useCallback, useEffect, useRef, useState} from 'react';
import {MediaItem} from '../types/music';

interface YTVideoData {
  video_id?: string;
  author?: string;
  title?: string;
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  loadPlaylist: (options: {
    list: string;
    listType: 'playlist';
    index?: number;
  }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getVideoData: () => YTVideoData;
  getPlaylist: () => string[] | null;
  getPlaylistIndex: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: {data: number}) => void;
        onError?: (event: {data: number}) => void;
        onAutoplayBlocked?: () => void;
      };
    },
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface LiveTrackInfo {
  videoId?: string;
  title?: string;
  author?: string;
}

interface UseYouTubePlayerOptions {
  onVideoEnded: () => void;
  onTrackMetadata: (itemId: string, info: LiveTrackInfo) => void;
}

let apiLoadPromise: Promise<void> | null = null;

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<void>((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previousCallback) previousCallback();
      resolve();
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

function mapPlayerErrorMessage(code: number): string {
  switch (code) {
    case 2:
      return 'Invalid YouTube video or playlist ID.';
    case 5:
      return 'HTML5 player error occurred.';
    case 100:
      return 'This video is unavailable or private.';
    case 101:
    case 150:
      return 'The video owner has disabled embedded playback.';
    default:
      return 'Unable to play this YouTube item.';
  }
}

export function useYouTubePlayer({
  onVideoEnded,
  onTrackMetadata,
}: UseYouTubePlayerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const isReadyRef = useRef(false);
  const pendingItemRef = useRef<MediaItem | null>(null);
  const currentItemRef = useRef<MediaItem | null>(null);
  const autoplayCheckTimerRef = useRef<number | null>(null);

  // Tracks whether the user expects playback to be active (vs explicitly paused)
  const userIntendedPlayRef = useRef(false);
  const hiddenTimestampRef = useRef(0);
  const bgResumeAttemptedRef = useRef(false);

  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;

  const onTrackMetadataRef = useRef(onTrackMetadata);
  onTrackMetadataRef.current = onTrackMetadata;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [liveTrack, setLiveTrack] = useState<LiveTrackInfo>({});
  const [playerError, setPlayerError] = useState<string | null>(null);

  const clearAutoplayTimer = useCallback(() => {
    if (autoplayCheckTimerRef.current !== null) {
      window.clearTimeout(autoplayCheckTimerRef.current);
      autoplayCheckTimerRef.current = null;
    }
  }, []);

  const syncMetadataFromPlayer = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      const data = player.getVideoData();
      if (data && (data.title || data.video_id)) {
        const info: LiveTrackInfo = {
          videoId: data.video_id || undefined,
          title: data.title?.trim() || undefined,
          author: data.author?.trim() || undefined,
        };
        setLiveTrack(info);
        if (currentItemRef.current) {
          onTrackMetadataRef.current(currentItemRef.current.id, info);
        }
      }
    } catch {
      // Ignore transient iframe read errors
    }
  }, []);

  const loadIntoPlayer = useCallback(
    (item: MediaItem) => {
      const player = playerRef.current;
      if (!player || !isReadyRef.current) {
        pendingItemRef.current = item;
        return;
      }

      clearAutoplayTimer();
      setPlayerError(null);
      setAutoplayBlocked(false);
      setLiveTrack({});
      userIntendedPlayRef.current = true;
      bgResumeAttemptedRef.current = false;

      if (item.type === 'playlist' && item.playlistId) {
        player.loadPlaylist({
          list: item.playlistId,
          listType: 'playlist',
          index: 0,
        });
      } else if (item.videoId) {
        player.loadVideoById(item.videoId);
      }

      // Detect silent browser autoplay suppression if player remains unstarted/cued
      autoplayCheckTimerRef.current = window.setTimeout(() => {
        if (!playerRef.current || !isReadyRef.current) return;
        if (!userIntendedPlayRef.current) return;
        try {
          const state = playerRef.current.getPlayerState();
          if (state === -1 || state === 5) {
            setIsBuffering(false);
            setAutoplayBlocked(true);
          }
        } catch {
          // Ignore
        }
      }, 3000);
    },
    [clearAutoplayTimer],
  );

  useEffect(() => {
    let mounted = true;

    void ensureYouTubeIframeApi().then(() => {
      if (!mounted || !containerRef.current || !window.YT?.Player) {
        return;
      }

      if (playerRef.current) {
        return;
      }

      playerRef.current = new window.YT.Player(containerRef.current, {
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (!mounted) return;
            isReadyRef.current = true;
            if (pendingItemRef.current) {
              const queued = pendingItemRef.current;
              pendingItemRef.current = null;
              loadIntoPlayer(queued);
            }
          },
          onStateChange: (event) => {
            if (!mounted || !playerRef.current) return;
            const player = playerRef.current;
            const state = event.data;
            // YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
            if (state === 1) {
              clearAutoplayTimer();
              bgResumeAttemptedRef.current = false;
              userIntendedPlayRef.current = true;
              setIsPlaying(true);
              setIsBuffering(false);
              setAutoplayBlocked(false);
              setPlayerError(null);
            } else if (state === 2) {
              clearAutoplayTimer();
              setIsPlaying(false);
              setIsBuffering(false);

              // If browser/OS auto-paused the video when tab went hidden, attempt one clean resume
              if (
                document.visibilityState === 'hidden' &&
                userIntendedPlayRef.current &&
                !bgResumeAttemptedRef.current
              ) {
                bgResumeAttemptedRef.current = true;
                window.setTimeout(() => {
                  if (
                    playerRef.current &&
                    isReadyRef.current &&
                    userIntendedPlayRef.current
                  ) {
                    try {
                      playerRef.current.playVideo();
                    } catch {
                      // Browser denied background resume; state remains paused and synced
                    }
                  }
                }, 120);
              } else if (
                document.visibilityState === 'visible' &&
                Date.now() - hiddenTimestampRef.current > 600
              ) {
                // User manually paused using the embedded iframe controls
                userIntendedPlayRef.current = false;
              }
            } else if (state === 3) {
              clearAutoplayTimer();
              setIsBuffering(true);
              setAutoplayBlocked(false);
            } else if (state === 5) {
              // Cued: if user requested play (e.g. playlist load), trigger playVideo()
              if (userIntendedPlayRef.current) {
                try {
                  player.playVideo();
                } catch {
                  // Ignore
                }
              }
            } else if (state === 0) {
              clearAutoplayTimer();
              setIsPlaying(false);
              setIsBuffering(false);

              // For playlists, let YouTube advance internal tracks until the last track finishes
              const active = currentItemRef.current;
              if (active?.type === 'playlist') {
                try {
                  const playlist = player.getPlaylist();
                  const index = player.getPlaylistIndex();
                  if (
                    Array.isArray(playlist) &&
                    index >= 0 &&
                    index < playlist.length - 1
                  ) {
                    return;
                  }
                } catch {
                  // Fall through to queue advance if playlist info unavailable
                }
              }

              onVideoEndedRef.current();
            }

            if (state === 1 || state === 3 || state === 5) {
              syncMetadataFromPlayer();
            }
          },
          onAutoplayBlocked: () => {
            if (!mounted) return;
            clearAutoplayTimer();
            userIntendedPlayRef.current = false;
            setIsPlaying(false);
            setIsBuffering(false);
            setAutoplayBlocked(true);
          },
          onError: (event) => {
            if (!mounted) return;
            clearAutoplayTimer();
            userIntendedPlayRef.current = false;
            setIsPlaying(false);
            setIsBuffering(false);
            setAutoplayBlocked(false);
            setPlayerError(mapPlayerErrorMessage(event.data));
          },
        },
      });
    });

    return () => {
      mounted = false;
      clearAutoplayTimer();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
        isReadyRef.current = false;
      }
    };
  }, [clearAutoplayTimer, loadIntoPlayer, syncMetadataFromPlayer]);

  // Handle background tab transitions & returning from screen lock
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenTimestampRef.current = Date.now();
        bgResumeAttemptedRef.current = false;
        return;
      }

      const player = playerRef.current;
      if (!player || !isReadyRef.current || !currentItemRef.current) return;

      try {
        const state = player.getPlayerState();
        // If OS paused playback solely during background/lock, resume seamlessly on return
        if (state === 2 && userIntendedPlayRef.current) {
          player.playVideo();
        }
        setIsPlaying(state === 1);
        setIsBuffering(state === 3);
        if (state === 1 || state === 2 || state === 5) {
          syncMetadataFromPlayer();
        }
      } catch {
        // Ignore
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncMetadataFromPlayer]);

  const playItem = useCallback(
    (item: MediaItem) => {
      currentItemRef.current = item;
      userIntendedPlayRef.current = true;
      setIsBuffering(true);
      setAutoplayBlocked(false);
      loadIntoPlayer(item);
    },
    [loadIntoPlayer],
  );

  const play = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      userIntendedPlayRef.current = true;
      setAutoplayBlocked(false);
      player.playVideo();
    } catch {
      // Ignore
    }
  }, []);

  const pause = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      userIntendedPlayRef.current = false;
      player.pauseVideo();
    } catch {
      // Ignore
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      const state = player.getPlayerState();
      if (state === 1) {
        userIntendedPlayRef.current = false;
        player.pauseVideo();
      } else {
        userIntendedPlayRef.current = true;
        setAutoplayBlocked(false);
        player.playVideo();
      }
    } catch {
      // Ignore if player not ready
    }
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      player.seekTo(Math.max(0, seconds), true);
    } catch {
      // Ignore
    }
  }, []);

  const getPlaybackPosition = useCallback((): {
    currentTime: number;
    duration: number;
  } => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) {
      return {currentTime: 0, duration: 0};
    }
    try {
      const currentTime = player.getCurrentTime();
      const duration = player.getDuration();
      return {
        currentTime: Number.isFinite(currentTime) ? currentTime : 0,
        duration: Number.isFinite(duration) ? duration : 0,
      };
    } catch {
      return {currentTime: 0, duration: 0};
    }
  }, []);

  const stop = useCallback(() => {
    clearAutoplayTimer();
    const player = playerRef.current;
    currentItemRef.current = null;
    pendingItemRef.current = null;
    userIntendedPlayRef.current = false;
    setIsPlaying(false);
    setIsBuffering(false);
    setAutoplayBlocked(false);
    setLiveTrack({});
    setPlayerError(null);
    if (player && isReadyRef.current) {
      try {
        player.stopVideo();
      } catch {
        // Ignore
      }
    }
  }, [clearAutoplayTimer]);

  const tryPlaylistNext = useCallback((): boolean => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return false;
    try {
      const playlist = player.getPlaylist();
      const index = player.getPlaylistIndex();
      if (Array.isArray(playlist) && index >= 0 && index < playlist.length - 1) {
        userIntendedPlayRef.current = true;
        player.nextVideo();
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, []);

  const tryPlaylistPrevious = useCallback((): boolean => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return false;
    try {
      const playlist = player.getPlaylist();
      const index = player.getPlaylistIndex();
      if (Array.isArray(playlist) && index > 0) {
        userIntendedPlayRef.current = true;
        player.previousVideo();
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, []);

  return {
    containerRef,
    isPlaying,
    isBuffering,
    autoplayBlocked,
    liveTrack,
    playerError,
    clearError: () => setPlayerError(null),
    playItem,
    play,
    pause,
    togglePlayPause,
    seekTo,
    getPlaybackPosition,
    stop,
    tryPlaylistNext,
    tryPlaylistPrevious,
  };
}
