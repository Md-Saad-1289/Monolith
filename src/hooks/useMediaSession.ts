import {useEffect} from 'react';
import {MediaItem} from '../types/music';
import {getVideoThumbnailUrl} from '../utils/youtube';
import {LiveTrackInfo} from './useYouTubePlayer';

interface UseMediaSessionOptions {
  activeItem: MediaItem | null;
  liveTrack: LiveTrackInfo;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onStop: () => void;
  onSeekTo: (seconds: number) => void;
  getPlaybackPosition: () => {currentTime: number; duration: number};
}

export function useMediaSession({
  activeItem,
  liveTrack,
  isPlaying,
  onPlay,
  onPause,
  onNext,
  onPrevious,
  onStop,
  onSeekTo,
  getPlaybackPosition,
}: UseMediaSessionOptions) {
  const title = activeItem ? liveTrack.title || activeItem.title : '';
  const artist = activeItem
    ? liveTrack.author ||
      activeItem.author ||
      (activeItem.type === 'playlist' ? activeItem.title : 'YouTube')
    : '';
  const album = activeItem
    ? activeItem.type === 'playlist'
      ? activeItem.title
      : 'Monolith'
    : '';
  const videoId = liveTrack.videoId || activeItem?.videoId;
  const artworkUrl = videoId
    ? getVideoThumbnailUrl(videoId)
    : activeItem?.thumbnailUrl;

  // Update lock screen metadata only when track details change (prevents notification flicker on pause/play)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const mediaSession = navigator.mediaSession;

    if (!activeItem) {
      mediaSession.metadata = null;
      return;
    }

    const artwork: MediaImage[] = artworkUrl
      ? [
          {
            src: artworkUrl,
            sizes: '320x180',
            type: 'image/jpeg',
          },
          ...(videoId
            ? [
                {
                  src: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                  sizes: '480x360',
                  type: 'image/jpeg',
                },
              ]
            : []),
        ]
      : [];

    if (typeof MediaMetadata !== 'undefined') {
      mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album,
        artwork,
      });
    }
  }, [activeItem, album, artist, artworkUrl, title, videoId]);

  // Sync playback state independently of metadata
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    navigator.mediaSession.playbackState = !activeItem
      ? 'none'
      : isPlaying
        ? 'playing'
        : 'paused';
  }, [activeItem, isPlaying]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const mediaSession = navigator.mediaSession;

    if (!activeItem) {
      const clearActions: MediaSessionAction[] = [
        'play',
        'pause',
        'previoustrack',
        'nexttrack',
        'seekbackward',
        'seekforward',
        'seekto',
        'stop',
      ];
      for (const action of clearActions) {
        try {
          mediaSession.setActionHandler(action, null);
        } catch {
          // Ignore unsupported actions
        }
      }
      return;
    }

    const setHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null,
    ) => {
      try {
        mediaSession.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported browser actions
      }
    };

    setHandler('play', () => onPlay());
    setHandler('pause', () => onPause());
    setHandler('nexttrack', () => onNext());
    setHandler('previoustrack', () => onPrevious());
    setHandler('stop', () => onStop());
    setHandler('seekbackward', (details) => {
      const {currentTime} = getPlaybackPosition();
      const offset = details.seekOffset ?? 10;
      onSeekTo(Math.max(0, currentTime - offset));
    });
    setHandler('seekforward', (details) => {
      const {currentTime, duration} = getPlaybackPosition();
      const offset = details.seekOffset ?? 10;
      const target =
        duration > 0 ? Math.min(duration, currentTime + offset) : currentTime + offset;
      onSeekTo(target);
    });
    setHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        onSeekTo(details.seekTime);
      }
    });

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('nexttrack', null);
      setHandler('previoustrack', null);
      setHandler('stop', null);
      setHandler('seekbackward', null);
      setHandler('seekforward', null);
      setHandler('seekto', null);
    };
  }, [
    activeItem,
    getPlaybackPosition,
    onNext,
    onPause,
    onPlay,
    onPrevious,
    onSeekTo,
    onStop,
  ]);

  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      !activeItem ||
      !isPlaying
    ) {
      return;
    }

    const updatePosition = () => {
      if (typeof navigator.mediaSession.setPositionState !== 'function') return;
      const {currentTime, duration} = getPlaybackPosition();
      if (duration > 0 && currentTime >= 0 && currentTime <= duration) {
        try {
          navigator.mediaSession.setPositionState({
            duration,
            playbackRate: 1,
            position: currentTime,
          });
        } catch {
          // Ignore transient state mismatch
        }
      }
    };

    updatePosition();
    const intervalId = window.setInterval(updatePosition, 2000);
    return () => window.clearInterval(intervalId);
  }, [activeItem, getPlaybackPosition, isPlaying]);
}
