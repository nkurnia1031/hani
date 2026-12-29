'use client';

import { useEffect, useRef, useState } from 'react';

interface SpotifyTrack {
  title: string;
  uri: string;
}

const SPOTIFY_ALBUM_URL = 'https://open.spotify.com/album/4yP0hdKOZPNshxUOjY0cZj';
const SPOTIFY_ALBUM_URI = 'spotify:album:4yP0hdKOZPNshxUOjY0cZj';

const AFTER_HOURS_TRACKS: SpotifyTrack[] = [
  { title: 'Alone Again', uri: 'spotify:track:6b5P51m8xx2XA6U7sdNZ5E' },
  { title: 'Too Late', uri: 'spotify:track:2K9Ovn1o2bTGqbsABGC6m3' },
  { title: 'Hardest To Love', uri: 'spotify:track:6kWxIqQDsKFYCJGbU4AjCX' },
  { title: 'Scared To Live', uri: 'spotify:track:4BGZF4oLbTL0pWm7C18pbv' },
  { title: 'Snowchild', uri: 'spotify:track:3WlbeuhfRSqU7ylK2Ui5U7' },
  { title: 'Escape From LA', uri: 'spotify:track:1sOW4PuG5X3Ie3EXUhAopJ' },
  { title: 'Heartless', uri: 'spotify:track:6bnF93Rx87YqUBLSgjiMU8' },
  { title: 'Faith', uri: 'spotify:track:3orEOtd8CPL8GFlpRpKuoE' },
  { title: 'Blinding Lights', uri: 'spotify:track:0VjIjW4GlUZAMYd2vXMi3b' },
  { title: 'In Your Eyes', uri: 'spotify:track:7szuecWAPwGoV1e5vGu8tl' },
  { title: 'Save Your Tears', uri: 'spotify:track:5QO79kh1waicV47BqGRL3g' },
  { title: 'Repeat After Me (Interlude)', uri: 'spotify:track:40U8d12pC5UHqmHwXjHjjl' },
  { title: 'After Hours', uri: 'spotify:track:2p8IUWQDrpjuFltbdgLOag' },
  { title: 'Until I Bleed Out', uri: 'spotify:track:2BcnxwxBuar5wjCaLqm5N3' },
];

interface SpotifyEmbedController {
  loadUri: (uri: string) => void;
  play: () => void;
  togglePlay: () => void;
  addListener: (event: string, cb: (e: { data?: { isPaused?: boolean; playingURI?: string } }) => void) => void;
  destroy?: () => void;
}

interface SpotifyIFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number; theme?: string },
    callback: (controller: SpotifyEmbedController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    __spotifyIFrameAPI?: SpotifyIFrameAPI;
  }
}

export default function SpotifyMiniPlayer() {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);

  const embedHostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SpotifyEmbedController | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    const initController = (api: SpotifyIFrameAPI) => {
      if (!mountedRef.current || !embedHostRef.current || controllerRef.current) return;
      api.createController(
        embedHostRef.current,
        {
          uri: SPOTIFY_ALBUM_URI,
          width: '100%',
          height: 352,
          theme: 'dark',
        },
        (ctrl) => {
          if (!mountedRef.current) {
            ctrl.destroy?.();
            return;
          }
          controllerRef.current = ctrl;
          setReady(true);
          ctrl.addListener('playback_update', (e) => {
            if (!mountedRef.current) return;
            const paused = e?.data?.isPaused;
            if (typeof paused === 'boolean') {
              setIsPlaying(!paused);
            }
            const uri = e?.data?.playingURI;
            if (uri) {
              const found = AFTER_HOURS_TRACKS.findIndex((t) => t.uri === uri);
              if (found >= 0) setTrackIdx(found);
            }
          });
        }
      );
    };

    if (window.__spotifyIFrameAPI) {
      initController(window.__spotifyIFrameAPI);
    } else {
      const prevReady = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = (api: SpotifyIFrameAPI) => {
        window.__spotifyIFrameAPI = api;
        prevReady?.(api);
        initController(api);
      };
      if (!document.getElementById('spotify-iframe-api')) {
        const script = document.createElement('script');
        script.id = 'spotify-iframe-api';
        script.src = 'https://open.spotify.com/embed/iframe-api/v1';
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      mountedRef.current = false;
      controllerRef.current?.destroy?.();
      controllerRef.current = null;
    };
  }, []);

  const handleTogglePlay = () => {
    const ctrl = controllerRef.current;
    if (!ctrl) {
      setPopoverOpen(true);
      return;
    }
    ctrl.togglePlay();
  };

  const handleStep = (delta: number) => {
    const nextIdx = (trackIdx + delta + AFTER_HOURS_TRACKS.length) % AFTER_HOURS_TRACKS.length;
    setTrackIdx(nextIdx);
    const ctrl = controllerRef.current;
    if (!ctrl) {
      setPopoverOpen(true);
      return;
    }
    ctrl.loadUri(AFTER_HOURS_TRACKS[nextIdx].uri);
    ctrl.play();
  };

  const currentTrack = AFTER_HOURS_TRACKS[trackIdx];

  return (
    <aside
      className="fixed bottom-24 sm:bottom-5 left-4 z-30 flex flex-col items-start gap-2"
      aria-label="Pemutar musik Spotify"
    >
      {/* Persistent Spotify iframe container: hidden visually when closed so playback continues uninterrupted */}
      <div
        aria-hidden={!popoverOpen}
        className={
          popoverOpen
            ? 'w-[320px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#240610]/96 border border-[#FAD6DF]/30 shadow-2xl p-2.5 space-y-2 transition-opacity duration-200 opacity-100'
            : 'fixed -left-[9999px] -top-[9999px] w-[320px] h-[352px] opacity-0 pointer-events-none overflow-hidden'
        }
        role="region"
        aria-label="Pemutar Album Spotify After Hours"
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
              href={SPOTIFY_ALBUM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-1 rounded text-[10px] font-semibold text-[#FAD6DF] border border-[#FAD6DF]/30 hover:bg-[#69122A] transition"
            >
              Buka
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
        <div ref={embedHostRef} className="w-full min-h-[352px] rounded-lg overflow-hidden bg-[#160409]" />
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
          <p className="text-[10px] text-[#FAD6DF]/80 truncate">After Hours</p>
        </button>

        <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Kontrol pemutar musik">
          <button
            type="button"
            onClick={() => handleStep(-1)}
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
            title={ready ? (isPlaying ? 'Jeda' : 'Putar') : 'Memuat Spotify...'}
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
            onClick={() => handleStep(1)}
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
