'use client';

import { useEffect, useRef, useState } from 'react';

interface TrackItem {
  title: string;
  videoId: string;
}

const AFTER_HOURS_TRACKS: TrackItem[] = [
  { title: 'Alone Again', videoId: 'JH398xAYpZA' },
  { title: 'Too Late', videoId: 'nl71vFvVOvw' },
  { title: 'Hardest To Love', videoId: 'pM3nIOYF2W8' },
  { title: 'Scared To Live', videoId: 'MzsU_sn2aIE' },
  { title: 'Snowchild', videoId: 'G0JKdFjWkLA' },
  { title: 'Escape From LA', videoId: 'vsARlcGW0jE' },
  { title: 'Heartless', videoId: '1DpH-icPpl0' },
  { title: 'Faith', videoId: 'RcS_8-a-sMg' },
  { title: 'Blinding Lights', videoId: 'fHI8X4OXluQ' },
  { title: 'In Your Eyes', videoId: 'E3QiD99jPAg' },
  { title: 'Save Your Tears', videoId: 'XXYlFuWEuKI' },
  { title: 'Repeat After Me (Interlude)', videoId: 'CE-Iy24NOTY' },
  { title: 'After Hours', videoId: 'ygTZZpVkmKg' },
  { title: 'Until I Bleed Out', videoId: 'iv1_FOdJ5s0' },
];

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (videoId: string) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function YouTubeMiniPlayer() {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const trackIdxRef = useRef(0);
  const mountedRef = useRef(false);

  useEffect(() => {
    trackIdxRef.current = trackIdx;
  }, [trackIdx]);

  useEffect(() => {
    mountedRef.current = true;

    const mountPlayer = () => {
      if (!mountedRef.current || !playerHostRef.current || playerRef.current || !window.YT?.Player) {
        return;
      }
      const yt = window.YT;
      playerRef.current = new yt.Player(playerHostRef.current, {
        width: '100%',
        height: 170,
        videoId: AFTER_HOURS_TRACKS[0].videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            if (mountedRef.current) setReady(true);
          },
          onStateChange: (event) => {
            if (!mountedRef.current) return;
            if (event.data === yt.PlayerState.PLAYING) {
              setIsPlaying(true);
            } else if (event.data === yt.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (event.data === yt.PlayerState.ENDED) {
              const next = (trackIdxRef.current + 1) % AFTER_HOURS_TRACKS.length;
              trackIdxRef.current = next;
              setTrackIdx(next);
              playerRef.current?.loadVideoById(AFTER_HOURS_TRACKS[next].videoId);
            }
          },
          onError: () => {
            if (!mountedRef.current) return;
            const next = (trackIdxRef.current + 1) % AFTER_HOURS_TRACKS.length;
            trackIdxRef.current = next;
            setTrackIdx(next);
            playerRef.current?.loadVideoById(AFTER_HOURS_TRACKS[next].videoId);
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        mountPlayer();
      };
      if (!document.getElementById('youtube-iframe-api')) {
        const script = document.createElement('script');
        script.id = 'youtube-iframe-api';
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      mountedRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore teardown errors
      }
      playerRef.current = null;
    };
  }, []);

  const playTrackAt = (index: number) => {
    const normalized = (index + AFTER_HOURS_TRACKS.length) % AFTER_HOURS_TRACKS.length;
    trackIdxRef.current = normalized;
    setTrackIdx(normalized);
    const player = playerRef.current;
    if (!player || !ready) {
      setPopoverOpen(true);
      return;
    }
    player.loadVideoById(AFTER_HOURS_TRACKS[normalized].videoId);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    const player = playerRef.current;
    if (!player || !ready) {
      setPopoverOpen(true);
      return;
    }
    if (isPlaying) {
      player.pauseVideo();
      setIsPlaying(false);
    } else {
      player.playVideo();
      setIsPlaying(true);
    }
  };

  const currentTrack = AFTER_HOURS_TRACKS[trackIdx];
  const youtubeUrl = `https://www.youtube.com/watch?v=${currentTrack.videoId}`;

  return (
    <aside
      className="fixed bottom-24 sm:bottom-5 left-4 z-30 flex flex-col items-start gap-2"
      aria-label="Pemutar musik YouTube"
    >
      {/* Persistent YouTube iframe container: kept mounted off-screen when closed so music keeps playing */}
      <div
        aria-hidden={!popoverOpen}
        className={
          popoverOpen
            ? 'w-[320px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#240610]/96 border border-[#FAD6DF]/30 shadow-2xl p-2.5 space-y-2 transition-opacity duration-200 opacity-100'
            : 'fixed -left-[9999px] -top-[9999px] w-[320px] h-[200px] opacity-0 pointer-events-none overflow-hidden'
        }
        role="region"
        aria-label="Pemutar Album After Hours (YouTube)"
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#FDF7F5] truncate">The Weeknd · After Hours</p>
            <p className="text-[10px] text-[#FAD6DF]/75 truncate">
              {trackIdx + 1}/{AFTER_HOURS_TRACKS.length} · {currentTrack.title}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-1 rounded text-[10px] font-semibold text-[#FAD6DF] border border-[#FAD6DF]/30 hover:bg-[#69122A] transition"
            >
              YouTube
            </a>
            <button
              type="button"
              onClick={() => setPopoverOpen(false)}
              aria-label="Tutup tampilan album (musik tetap berjalan)"
              title="Tutup (musik tetap berjalan)"
              className="w-6 h-6 rounded text-xs text-[#FDF7F5] hover:bg-[#69122A] flex items-center justify-center transition"
            >
              ×
            </button>
          </div>
        </div>

        <div className="w-full h-[170px] rounded-lg overflow-hidden bg-[#160409] border border-[#FAD6DF]/15">
          <div ref={playerHostRef} className="w-full h-full" />
        </div>

        <ul className="max-h-40 overflow-y-auto divide-y divide-[#FAD6DF]/10 rounded-lg bg-[#160409]/70 border border-[#FAD6DF]/15">
          {AFTER_HOURS_TRACKS.map((track, idx) => {
            const active = idx === trackIdx;
            return (
              <li key={track.videoId}>
                <button
                  type="button"
                  onClick={() => playTrackAt(idx)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] transition ${
                    active
                      ? 'bg-[#69122A]/85 text-[#FDF7F5] font-semibold'
                      : 'text-[#FAD6DF]/85 hover:bg-[#69122A]/40'
                  }`}
                >
                  <span className="truncate">
                    <span className="opacity-60 mr-1.5">{idx + 1}.</span>
                    {track.title}
                  </span>
                  {active && <span className="text-[10px] text-[#F28599] shrink-0">{isPlaying ? '▶' : '❚❚'}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Compact Mini Controller Bar */}
      <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#240610]/94 border border-[#FAD6DF]/30 shadow-xl">
        <button
          type="button"
          onClick={() => setPopoverOpen((prev) => !prev)}
          aria-expanded={popoverOpen}
          aria-label="Buka atau tutup daftar lagu After Hours"
          title="Klik untuk buka/tutup daftar lagu"
          className="w-10 h-10 rounded-full bg-[#160409] border-2 border-[#F28599] flex items-center justify-center relative shrink-0 hover:scale-105 transition"
        >
          <span
            className={`vinyl-disc ${isPlaying ? 'spinning' : ''} w-7 h-7 rounded-full flex items-center justify-center`}
            style={{
              background:
                'repeating-radial-gradient(circle, #22060E 0px, #22060E 2px, #3E0B1A 3px, #22060E 4px)',
            }}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#F28599] border border-[#FDF7F5]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPopoverOpen((prev) => !prev)}
          className="hidden sm:block text-left pr-1 max-w-[130px] min-w-0"
          title="Klik untuk buka/tutup daftar lagu"
        >
          <p className="text-[11px] font-semibold text-[#FDF7F5] leading-tight truncate">{currentTrack.title}</p>
          <p className="text-[10px] text-[#FAD6DF]/80 truncate">After Hours · Full</p>
        </button>

        <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Kontrol pemutar musik">
          <button
            type="button"
            onClick={() => playTrackAt(trackIdx - 1)}
            aria-label="Lagu sebelumnya"
            title="Sebelumnya"
            className="w-8 h-8 rounded-md text-[#FAD6DF] hover:bg-[#69122A] flex items-center justify-center transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
            title={ready ? (isPlaying ? 'Jeda' : 'Putar') : 'Memuat pemutar...'}
            className="w-8 h-8 rounded-full bg-[#F28599] text-[#240610] hover:bg-[#FAD6DF] flex items-center justify-center transition shadow"
          >
            {isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => playTrackAt(trackIdx + 1)}
            aria-label="Lagu berikutnya"
            title="Berikutnya"
            className="w-8 h-8 rounded-md text-[#FAD6DF] hover:bg-[#69122A] flex items-center justify-center transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
