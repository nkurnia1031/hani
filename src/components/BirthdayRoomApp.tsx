'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { CAMERA_VIEWS_BY_MODE, ZONE_ORDER } from '@/lib/camera';
import { DEFAULT_BOARD_STATE, STORAGE_KEY } from '@/lib/defaults';
import { LoungeAudioController } from '@/lib/audio';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  BoardState,
  CameraViewKey,
  DoodleStamp,
  GalleryItem,
  GiftItem,
  OrientationMode,
  PaperStyle,
  WishItem,
} from '@/types/board';
import { BackArrowIcon, ChevronLeftIcon, ChevronRightIcon, ConfettiIcon, CrownIcon, StampIcon } from './Icons';
import OwnerStudioDrawer from './OwnerStudioDrawer';
import RoomStage from './RoomStage';
import { AddWishModal, AllWishesModal } from './WishModals';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export default function BirthdayRoomApp() {
  const supabaseLive = isSupabaseConfigured();
  const [state, setState] = useState<BoardState>(DEFAULT_BOARD_STATE);
  const [loading, setLoading] = useState<boolean>(supabaseLive);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [mode, setMode] = useState<OrientationMode>('landscape');
  const [currentKey, setCurrentKey] = useState<CameraViewKey>('overview');
  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const [activeDeepPhoto, setActiveDeepPhoto] = useState<GalleryItem | null>(null);
  const [activeDeepGiftId, setActiveDeepGiftId] = useState<string | null>(null);

  const [showAddWish, setShowAddWish] = useState(false);
  const [showAllWishes, setShowAllWishes] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showStudioDrawer, setShowStudioDrawer] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [serverInitialized, setServerInitialized] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [spotifyOpen, setSpotifyOpen] = useState(false);
  const SPOTIFY_ALBUM_URL = 'https://open.spotify.com/album/4yP0hdKOZPNshxUOjY0cZj';
  const SPOTIFY_EMBED_URL = 'https://open.spotify.com/embed/album/4yP0hdKOZPNshxUOjY0cZj?utm_source=generator&theme=0';
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceElapsed, setVoiceElapsed] = useState(0);

  const audioRef = useRef<LoungeAudioController | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const persistServerBoard = useCallback((next: BoardState) => {
    void (async () => {
      try {
        const res = await fetch('/api/board', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ board: next }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setErrorMsg(data.error || 'Gagal menyimpan perubahan ke server.');
          return;
        }
        setErrorMsg(null);
      } catch {
        setErrorMsg('Gagal menghubungi server saat menyimpan perubahan.');
      }
    })();
  }, []);

  // Load initial data from Supabase or Server Store (/api/board)
  useEffect(() => {
    if (!supabaseLive) {
      let cancelled = false;
      setLoading(true);
      void (async () => {
        try {
          const res = await fetch('/api/board', { cache: 'no-store' });
          if (!res.ok) throw new Error('Gagal memuat data ruang dari server.');
          const data = (await res.json()) as {
            initialized?: boolean;
            isOwner?: boolean;
            ownerEmail?: string | null;
            board?: BoardState;
          };
          if (cancelled) return;
          if (data.board?.hero && Array.isArray(data.board.gifts)) {
            setState(data.board);
          }
          const authed = Boolean(data.isOwner);
          setIsOwner(authed);
          setServerInitialized(Boolean(data.initialized));
          if (data.ownerEmail) setLoginEmail(data.ownerEmail);
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore
          }
          const params = new URLSearchParams(window.location.search);
          if (params.get('studio') === '1' && authed) {
            setShowStudioDrawer(true);
            window.history.replaceState({}, '', '/');
          }
        } catch {
          if (!cancelled) setErrorMsg('Gagal memuat data ruang dari server, menampilkan data cadangan.');
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    const supabase = createClient();
    if (!supabase) return;

    let cancelled = false;
    async function hydrate() {
      setLoading(true);
      try {
        const [cfgRes, galRes, giftRes, wishRes, userRes] = await Promise.all([
          supabase!.from('board_config').select('*').eq('id', 'main').maybeSingle(),
          supabase!.from('gallery_items').select('*').order('sort_order', { ascending: true }),
          supabase!.from('gift_items').select('*').order('created_at', { ascending: false }),
          supabase!.from('wishes').select('*').order('created_at', { ascending: false }),
          supabase!.auth.getUser(),
        ]);

        if (cancelled) return;
        setIsOwner(Boolean(userRes.data.user));

        setState((prev) => ({
          hero: cfgRes.data
            ? {
                chapter: cfgRes.data.chapter,
                title: cfgRes.data.title,
                dateMeta: cfgRes.data.date_meta,
                subtitle: cfgRes.data.subtitle,
                photo: cfgRes.data.hero_photo_url,
                caption: cfgRes.data.hero_caption,
              }
            : prev.hero,
          monologue: cfgRes.data
            ? {
                date: cfgRes.data.monologue_date,
                title: cfgRes.data.monologue_title,
                paragraphs: Array.isArray(cfgRes.data.monologue_paragraphs)
                  ? cfgRes.data.monologue_paragraphs
                  : prev.monologue.paragraphs,
                signature: cfgRes.data.monologue_signature,
                voiceNoteUrl: cfgRes.data.voice_note_url,
              }
            : prev.monologue,
          gallery:
            galRes.data && galRes.data.length > 0
              ? galRes.data.map((g) => ({
                  id: g.id,
                  src: g.photo_url,
                  caption: g.caption,
                  tilt: g.tilt_deg || '-2deg',
                }))
              : prev.gallery,
          gifts:
            giftRes.data && giftRes.data.length > 0
              ? giftRes.data.map((g) => ({
                  id: g.id,
                  name: g.name,
                  note: g.note || '',
                  url: g.store_url,
                  photo: g.photo_url,
                  claimed: Boolean(g.is_claimed),
                }))
              : prev.gifts,
          wishes:
            wishRes.data && wishRes.data.length > 0
              ? wishRes.data.map((w) => ({
                  id: w.id,
                  author: w.author_name || 'Anonim',
                  message: w.message,
                  style: (w.paper_style as PaperStyle) || 'blush',
                  stamp: (w.stamp as DoodleStamp) || 'cherry',
                }))
              : prev.wishes,
        }));
      } catch {
        if (!cancelled) setErrorMsg('Gagal memuat data dari Supabase. Menampilkan cadangan lokal.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void hydrate();

    // Realtime subscriptions for live wishes & gift claims
    const channel = supabase
      .channel('board-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gift_items' }, () => {
        void hydrate();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wishes' }, () => {
        void hydrate();
      })
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [supabaseLive]);

  // Orientation sync (16:9 desktop vs 9:16 mobile portrait)
  useEffect(() => {
    const syncOrientation = () => {
      const next: OrientationMode = window.innerWidth <= window.innerHeight ? 'portrait' : 'landscape';
      setMode(next);
      document.body.classList.toggle('is-portrait', next === 'portrait');
    };
    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
    };
  }, []);

  // Prezi 2-phase camera choreography
  const goToView = useCallback(
    (nextKey: CameraViewKey) => {
      const prevKey = currentKey;
      setCurrentKey(nextKey);
      setPanelOpen(false);
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);

      if (nextKey !== 'overview') {
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const isDeepHop = nextKey.endsWith('-deep') || prevKey.endsWith('-deep');
        const delay = reduced ? 60 : isDeepHop ? 680 : 1320;
        revealTimerRef.current = window.setTimeout(() => {
          setPanelOpen(true);
        }, delay);
      }
    },
    [currentKey]
  );

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (showAddWish || showAllWishes || showLoginModal || showStudioDrawer) {
          setShowAddWish(false);
          setShowAllWishes(false);
          setShowLoginModal(false);
          setShowStudioDrawer(false);
          return;
        }
        const parent = CAMERA_VIEWS_BY_MODE[mode][currentKey].parent;
        if (parent) goToView(parent);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const base = currentKey === 'gift-deep' ? 'gifts' : currentKey.replace('-deep', '');
        const idx = Math.max(0, ZONE_ORDER.indexOf(base as (typeof ZONE_ORDER)[number]));
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % ZONE_ORDER.length
            : (idx - 1 + ZONE_ORDER.length) % ZONE_ORDER.length;
        goToView(ZONE_ORDER[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentKey, goToView, mode, showAddWish, showAllWishes, showLoginModal, showStudioDrawer]);

  const triggerConfetti = () => {
    void confetti({
      particleCount: 65,
      spread: 72,
      origin: { y: 0.65 },
      colors: ['#F28599', '#69122A', '#FAD6DF', '#FFE3B8'],
    });
  };

  const toggleBgm = () => {
    if (!audioRef.current) audioRef.current = new LoungeAudioController();
    if (bgmPlaying) {
      audioRef.current.stopBgm();
      setBgmPlaying(false);
    } else {
      audioRef.current.startBgm();
      setBgmPlaying(true);
    }
  };

  const toggleVoiceNote = () => {
    if (!audioRef.current) audioRef.current = new LoungeAudioController();
    if (voicePlaying) {
      if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
      setVoicePlaying(false);
      return;
    }
    setVoicePlaying(true);
    let sec = voiceElapsed >= 24 ? 0 : voiceElapsed;
    audioRef.current.playVoiceDemoPulse(sec);
    voiceTimerRef.current = window.setInterval(() => {
      sec += 1;
      setVoiceElapsed(sec);
      if (sec % 2 === 0) audioRef.current?.playVoiceDemoPulse(sec);
      if (sec >= 24) {
        if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
        setVoicePlaying(false);
        setVoiceElapsed(0);
      }
    }, 1000);
  };

  const uploadMedia = async (file: File): Promise<string> => {
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Ukuran gambar maksimal 5 MB.');
    }
    if (!supabaseLive) {
      return fileToDataUrl(file);
    }
    const supabase = createClient()!;
    const ext = file.name.split('.').pop() || 'webp';
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('board-media').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('board-media').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleToggleClaim = async (gift: GiftItem) => {
    const nextClaimed = !gift.claimed;
    setState((prev) => ({
      ...prev,
      gifts: prev.gifts.map((g) => (g.id === gift.id ? { ...g, claimed: nextClaimed } : g)),
    }));

    if (supabaseLive) {
      const supabase = createClient()!;
      const { error } = await supabase.rpc('toggle_gift_claim', { target_gift_id: gift.id });
      if (error) {
        setErrorMsg('Gagal memperbarui status claim hadiah. Coba lagi.');
        return;
      }
    } else {
      const res = await fetch(`/api/board/gifts/${encodeURIComponent(gift.id)}/claim`, { method: 'POST' });
      if (!res.ok) {
        setState((prev) => ({
          ...prev,
          gifts: prev.gifts.map((g) => (g.id === gift.id ? { ...g, claimed: !nextClaimed } : g)),
        }));
        setErrorMsg('Gagal memperbarui status claim hadiah. Coba lagi.');
        return;
      }
    }
    showToast(nextClaimed ? 'Hadiah berhasil di-claim secara rahasia.' : 'Status claim dibatalkan.');
    if (nextClaimed) triggerConfetti();
  };

  const handleAddWish = async (payload: { author: string; message: string; style: PaperStyle; stamp: DoodleStamp }) => {
    setBusy(true);
    try {
      if (supabaseLive) {
        const supabase = createClient()!;
        const { data, error } = await supabase
          .from('wishes')
          .insert({
            author_name: payload.author,
            message: payload.message,
            paper_style: payload.style,
            stamp: payload.stamp,
          })
          .select()
          .single();
        if (error) throw error;
        const created: WishItem = {
          id: data.id,
          author: data.author_name,
          message: data.message,
          style: data.paper_style,
          stamp: data.stamp,
        };
        setState((prev) => ({ ...prev, wishes: [created, ...prev.wishes] }));
      } else {
        const res = await fetch('/api/board/wishes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { ok?: boolean; wish?: WishItem; error?: string };
        if (!res.ok || !data.wish) throw new Error(data.error || 'Gagal menyimpan ucapan.');
        setState((prev) => ({ ...prev, wishes: [data.wish!, ...prev.wishes] }));
      }
      showToast('Love Note berhasil ditempel ke dinding.');
      triggerConfetti();
    } catch {
      setErrorMsg('Gagal menyimpan ucapan. Silakan coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setBusy(true);
    try {
      if (supabaseLive) {
        const supabase = createClient()!;
        const { error } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password: loginPass,
        });
        if (error) {
          setLoginError('Email atau kata sandi Supabase tidak cocok.');
          return;
        }
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: loginEmail.trim(), password: loginPass }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setLoginError(data.error || 'Email atau kata sandi pemilik tidak cocok.');
          return;
        }
        setServerInitialized(true);
      }
      setIsOwner(true);
      setShowLoginModal(false);
      setShowStudioDrawer(true);
      showToast('Selamat datang di Owner Studio.');
    } finally {
      setBusy(false);
    }
  };

  const viewCfg = CAMERA_VIEWS_BY_MODE[mode][currentKey];
  const editionLabel = `${state.hero.chapter}: ${state.hero.title}`;
  const availGiftCount = state.gifts.filter((g) => !g.claimed).length;
  const claimedGiftCount = state.gifts.length - availGiftCount;
  const activeDeepGift = state.gifts.find((g) => g.id === activeDeepGiftId) ?? null;
  const baseZone = currentKey === 'gift-deep' ? 'gifts' : currentKey.replace('-deep', '');

  return (
    <>
      <RoomStage
        mode={mode}
        currentKey={currentKey}
        editionLabel={editionLabel}
        wishCount={state.wishes.length}
        availGiftCount={availGiftCount}
        onNavigate={(z) => goToView(z)}
      />

      {/* Optical Bokeh Dimmer (1 of 2 allowed blur surfaces under R-10) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-15 pointer-events-none transition-all duration-700 ${
          panelOpen ? 'opacity-100 backdrop-blur-[4px]' : 'opacity-0 backdrop-blur-none'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(24, 5, 11, 0.22) 0%, rgba(16, 3, 8, 0.72) 100%)',
        }}
      />

      {/* Top Header */}
      <header className="fixed top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToView('overview')}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-md bg-[#240610]/94 border border-[#FAD6DF]/35 text-[#FDF7F5] hover:bg-[#69122A] shadow-lg transition"
            aria-label="Kembali ke tampilan Overview ruangan"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#F28599]" aria-hidden="true" />
            <span className="font-editorial italic font-semibold text-base sm:text-lg leading-none">
              {editionLabel}
            </span>
          </button>

          {viewCfg.parent && (
            <button
              type="button"
              onClick={() => goToView(viewCfg.parent!)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#F28599] text-[#380917] text-xs font-bold shadow-lg hover:bg-[#FAD6DF] transition"
            >
              <BackArrowIcon />
              <span>{viewCfg.backLabel || 'Kembali'}</span>
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={triggerConfetti}
            className="min-h-[44px] px-4 rounded-md bg-[#240610]/94 border border-[#FAD6DF]/35 text-[#FAD6DF] hover:bg-[#69122A] text-xs font-semibold shadow-lg transition hidden sm:inline-flex items-center gap-1.5"
            aria-label="Rayakan dengan confetti"
          >
            <ConfettiIcon />
            <span>Rayakan</span>
          </button>

          <button
            type="button"
            onClick={() => (isOwner ? setShowStudioDrawer(true) : setShowLoginModal(true))}
            className="min-h-[44px] px-4 rounded-md bg-[#69122A] border border-[#FAD6DF]/35 text-[#FDF7F5] hover:bg-[#821836] text-xs font-semibold shadow-lg transition inline-flex items-center gap-2"
            aria-label="Masuk ke Owner Studio"
          >
            <CrownIcon />
            <span>{isOwner ? 'Studio Aktif' : 'Owner Studio'}</span>
          </button>
        </div>
      </header>

      {/* Loading & Error Banners (R-27) */}
      {loading && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-md bg-[#240610]/95 border border-[#FAD6DF]/35 text-[#FDF7F5] px-4 py-2.5 text-xs shadow-xl"
        >
          Memuat ruangan Chapter 23...
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92vw] rounded-md bg-[#69122A] border border-[#FAD6DF]/50 text-[#FDF7F5] px-4 py-3 shadow-2xl flex items-center justify-between gap-3"
        >
          <p className="text-xs leading-snug">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="min-h-[44px] min-w-[44px] px-3 rounded-md bg-[#380917] text-xs font-semibold text-[#FAD6DF] hover:bg-[#4A0B1C] shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-md bg-[#69122A] border border-[#FAD6DF]/40 text-[#FDF7F5] px-4 py-2.5 text-xs font-medium shadow-2xl"
        >
          {toastMsg}
        </div>
      )}

      {/* Interactive Zoom Panels */}
      <div className="fixed inset-0 z-20 flex items-center justify-center pt-[76px] pb-[92px] px-4 pointer-events-none">
        {currentKey === 'hero' && (
          <section
            aria-labelledby="hero-title-heading"
            className={`w-full max-w-2xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="lined-paper rounded-sm p-6 sm:p-8 border border-[#69122A]/20 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5">
                <div className="polaroid-card" style={{ transform: 'rotate(-2.5deg)' }}>
                  {state.hero.photo ? (
                    <img
                      src={state.hero.photo}
                      alt="Foto utama edisi ulang tahun Hani"
                      width={400}
                      height={533}
                      className="w-full aspect-[3/4] object-cover block"
                    />
                  ) : (
                    <div className="w-full aspect-[3/4] bg-[#FCE3E9] flex items-center justify-center text-center p-4 text-xs text-[#7C4453]">
                      Belum ada foto utama. Unggah melalui Owner Studio.
                    </div>
                  )}
                  <p className="mt-2 text-center font-hand text-xl text-[#69122A]">{state.hero.caption} &#9825;</p>
                </div>
              </div>
              <div className="sm:col-span-7">
                <p className="font-editorial italic text-sm font-semibold text-[#69122A]">{state.hero.dateMeta}</p>
                <h1 id="hero-title-heading" className="font-editorial text-4xl sm:text-5xl font-bold text-[#69122A] leading-tight mt-1">
                  <span className="block font-hand text-3xl text-[#9C2847] font-semibold">{state.hero.chapter}</span>
                  <span>{state.hero.title}</span>
                </h1>
                <p className="mt-3 font-editorial text-lg leading-relaxed text-[#4A0B1C]">{state.hero.subtitle}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" onClick={() => goToView('monologue')} className="min-h-[44px] px-5 py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C] transition">
                    Buka Buku Monolog
                  </button>
                  <button type="button" onClick={() => goToView('gifts')} className="min-h-[44px] px-4 py-2.5 rounded-md bg-[#FCE3E9] border border-[#69122A]/25 text-[#69122A] text-xs font-semibold hover:bg-[#FAD6DF] transition">
                    Lihat Wishlist
                  </button>
                  <button type="button" onClick={() => goToView('wishes')} className="min-h-[44px] px-4 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-[#69122A] text-xs font-semibold hover:bg-[#FCE3E9] transition">
                    Tulis Ucapan
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {currentKey === 'gallery' && (
          <section
            aria-labelledby="gallery-heading"
            className={`w-full max-w-3xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="flex items-end justify-between mb-4 px-1">
              <div>
                <p className="font-editorial italic text-sm text-[#FAD6DF]">Kolase Dinding Malam</p>
                <h2 id="gallery-heading" className="font-hand text-4xl sm:text-5xl font-bold text-[#FDF7F5] leading-none">
                  Frames of the Year &#9825;
                </h2>
              </div>
              <p className="text-xs text-[#FAD6DF]">Klik foto mana pun untuk Double Zoom</p>
            </div>
            {state.gallery.length === 0 ? (
              <div className="p-6 text-center lined-pink rounded-sm text-xs">Belum ada foto di galeri.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {state.gallery.map((item) => (
                  <article key={item.id} className="polaroid-card transition hover:-translate-y-1" style={{ transform: `rotate(${item.tilt})` }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDeepPhoto(item);
                        goToView('gallery-deep');
                      }}
                      className="block w-full text-left"
                      aria-label={`Double zoom foto ${item.caption}`}
                    >
                      <img src={item.src} alt={item.caption} width={300} height={225} className="w-full aspect-[4/3] object-cover block" />
                      <p className="mt-2 font-hand text-xl text-[#69122A] text-center truncate">{item.caption}</p>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {currentKey === 'gallery-deep' && activeDeepPhoto && (
          <section
            aria-labelledby="gallery-deep-caption"
            className={`w-full max-w-lg max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="polaroid-card p-3 pb-6">
              <img src={activeDeepPhoto.src} alt={activeDeepPhoto.caption} width={640} height={480} className="w-full max-h-[64vh] object-cover block" />
              <p id="gallery-deep-caption" className="mt-3 text-center font-hand text-3xl text-[#69122A]">
                {activeDeepPhoto.caption}
              </p>
            </div>
          </section>
        )}

        {currentKey === 'monologue' && (
          <section
            aria-labelledby="monologue-heading"
            className={`w-full max-w-3xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="rounded-md bg-[#5A1024] p-2.5 sm:p-3.5 shadow-2xl border border-[#FAD6DF]/25">
              <div className="flex flex-col sm:flex-row rounded-sm bg-[#FDF6F5] overflow-hidden">
                <div className="lined-paper p-6 sm:w-[44%] flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-[#69122A]/12">
                  <div>
                    <p className="font-editorial italic text-sm font-semibold text-[#69122A]">Buku Harian Chapter 23</p>
                    <p className="font-hand text-2xl text-[#7C4453] mt-0.5">{state.monologue.date}</p>
                    <div className="polaroid-card mt-4 w-44 mx-auto" style={{ transform: 'rotate(-2deg)' }}>
                      {state.hero.photo ? (
                        <img src={state.hero.photo} alt="Iced Americano dan buku di depan jendela kota" width={300} height={225} className="w-full aspect-[4/3] object-cover block" />
                      ) : (
                        <div className="w-full aspect-[4/3] bg-[#FCE3E9] flex items-center justify-center text-[10px] text-[#7C4453] p-2 text-center">
                          Tambahkan foto di Studio
                        </div>
                      )}
                      <p className="mt-1.5 text-center font-hand text-lg text-[#69122A]">After Hours &#9825;</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center gap-3 bg-[#FCE3E9] border border-[#69122A]/20 px-3.5 py-2.5 rounded-md">
                    <button
                      type="button"
                      onClick={toggleVoiceNote}
                      className="w-11 h-11 rounded-full bg-[#69122A] text-[#FDF7F5] hover:bg-[#4A0B1C] flex items-center justify-center shrink-0 transition"
                      aria-label={voicePlaying ? 'Jeda rekaman suara monolog' : 'Putar rekaman suara monolog'}
                    >
                      {voicePlaying ? '||' : '▶'}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#69122A] truncate">Voice Note di Buku</p>
                      <div className="mt-1 h-1.5 w-full bg-[#69122A]/15 rounded-sm overflow-hidden">
                        <div className="h-full bg-[#69122A] transition-all duration-300" style={{ width: `${(voiceElapsed / 24) * 100}%` }} />
                      </div>
                      <p className="text-[10px] text-[#7C4453] mt-1">
                        0:{String(voiceElapsed).padStart(2, '0')} / 0:24 (Audio Demo)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lined-paper p-6 sm:flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-editorial italic text-sm font-semibold text-[#8B223E]">Halaman Monolog</span>
                      <button
                        type="button"
                        onClick={() => goToView('monologue-deep')}
                        className="min-h-[44px] px-3.5 py-2 rounded-md bg-[#FCE3E9] border border-[#69122A]/25 text-xs font-semibold text-[#69122A] hover:bg-[#69122A] hover:text-[#FDF7F5] transition"
                      >
                        Perbesar Halaman
                      </button>
                    </div>
                    <h2 id="monologue-heading" className="font-hand text-3xl sm:text-4xl font-bold text-[#69122A] leading-tight mb-3">
                      {state.monologue.title}
                    </h2>
                    <div className="font-editorial text-lg leading-relaxed text-[#4A0B1C] space-y-3">
                      {state.monologue.paragraphs.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 pt-3 border-t border-[#69122A]/12 flex items-end justify-between">
                    <div>
                      <p className="font-hand text-lg text-[#7C4453]">With cherry kisses,</p>
                      <p className="font-hand text-3xl font-bold text-[#69122A]">{state.monologue.signature} &#9825;</p>
                    </div>
                    <span className="font-hand text-sm text-[#7C4453]">hal. 23</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {currentKey === 'monologue-deep' && (
          <section
            aria-labelledby="monologue-deep-heading"
            className={`w-full max-w-xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="lined-paper p-8 sm:p-10 rounded-sm border border-[#69122A]/20">
              <p className="font-editorial italic text-sm font-semibold text-[#8B223E] mb-1">Mode Baca Dekat, Halaman 23</p>
              <h2 id="monologue-deep-heading" className="font-hand text-4xl sm:text-5xl font-bold text-[#69122A] leading-tight mb-5">
                {state.monologue.title}
              </h2>
              <div className="font-editorial text-xl leading-[1.7] text-[#4A0B1C] space-y-4">
                {state.monologue.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <p className="mt-6 font-hand text-4xl font-bold text-[#69122A]">{state.monologue.signature} &#9825;</p>
            </div>
          </section>
        )}

        {currentKey === 'gifts' && (
          <section
            aria-labelledby="gifts-heading"
            className={`w-full max-w-3xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="flex flex-wrap items-end justify-between gap-2 mb-4 px-1">
              <div>
                <p className="font-editorial italic text-sm text-[#FAD6DF]">Sudut Meja &amp; Wishlist</p>
                <h2 id="gifts-heading" className="font-hand text-4xl sm:text-5xl font-bold text-[#FDF7F5] leading-none">
                  The Gift Edit Wishlist
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-[#F28599]">
                  {availGiftCount} tersedia, {claimedGiftCount} claimed
                </p>
                <p className="text-[11px] text-[#FAD6DF]/90">Klik foto untuk buka toko, atau langsung Claim tanpa nama.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.gifts.map((gift) => (
                <article key={gift.id} className={`gift-card ${gift.claimed ? 'is-claimed' : ''} polaroid-card p-3 flex flex-col justify-between`}>
                  <div>
                    <div className="relative overflow-hidden">
                      <a href={gift.url} target="_blank" rel="noopener noreferrer" className="block group" aria-label={`Buka link toko ${gift.name}`}>
                        <img src={gift.photo} alt={gift.name} width={400} height={266} className="gift-photo w-full aspect-[3/2] object-cover block transition duration-300 group-hover:scale-[1.03]" />
                        {gift.claimed ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#69122A]/25 pointer-events-none">
                            <span className="px-5 py-1.5 bg-[#69122A] text-[#FDF7F5] border-y border-[#FAD6DF]/60 font-editorial font-bold text-lg tracking-[0.22em] -rotate-6 shadow-lg">
                              CLAIMED
                            </span>
                          </div>
                        ) : (
                          <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-sm bg-[#69122A]/90 text-[#FDF7F5] text-[10px] font-semibold">
                            Buka Toko
                          </span>
                        )}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDeepGiftId(gift.id);
                          goToView('gift-deep');
                        }}
                        className="absolute top-2 left-2 min-h-[44px] px-3 py-2 rounded-md bg-[#FDF7F5]/95 border border-[#69122A]/25 text-[#69122A] text-xs font-bold hover:bg-[#FCE3E9]"
                      >
                        Perbesar
                      </button>
                    </div>
                    <div className="mt-2.5 px-0.5">
                      <a href={gift.url} target="_blank" rel="noopener noreferrer" className="font-editorial font-bold text-lg leading-snug text-[#4A0B1C] hover:text-[#69122A] transition block">
                        {gift.name}
                      </a>
                      {gift.note && <p className="text-xs text-[#7C4453] mt-0.5">{gift.note}</p>}
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 px-0.5 border-t border-[#69122A]/12 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#7C4453]">
                      {gift.claimed ? 'Sudah di-claim (rahasia)' : 'Masih tersedia'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleClaim(gift)}
                      className={`min-h-[44px] px-4 py-2 rounded-md text-xs font-semibold transition ${
                        gift.claimed
                          ? 'border border-[#69122A] text-[#69122A] hover:bg-[#FCE3E9]'
                          : 'bg-[#69122A] text-[#FDF7F5] hover:bg-[#4A0B1C]'
                      }`}
                    >
                      {gift.claimed ? 'Batal Claim' : 'Claim Hadiah'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {currentKey === 'gift-deep' && activeDeepGift && (
          <section
            aria-labelledby="gift-deep-name"
            className={`w-full max-w-md max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <article className={`gift-card ${activeDeepGift.claimed ? 'is-claimed' : ''} polaroid-card p-4`}>
              <a href={activeDeepGift.url} target="_blank" rel="noopener noreferrer" className="block relative overflow-hidden">
                <img src={activeDeepGift.photo} alt={activeDeepGift.name} width={480} height={320} className="gift-photo w-full aspect-[3/2] object-cover block" />
                {activeDeepGift.claimed && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#69122A]/25 pointer-events-none">
                    <span className="px-5 py-1.5 bg-[#69122A] text-[#FDF7F5] border-y border-[#FAD6DF]/60 font-editorial font-bold text-lg tracking-[0.22em] -rotate-6 shadow-lg">
                      CLAIMED
                    </span>
                  </div>
                )}
              </a>
              <a id="gift-deep-name" href={activeDeepGift.url} target="_blank" rel="noopener noreferrer" className="mt-3 block font-editorial font-bold text-2xl text-[#4A0B1C]">
                {activeDeepGift.name}
              </a>
              {activeDeepGift.note && <p className="text-xs text-[#7C4453] mt-1">{activeDeepGift.note}</p>}
              <div className="mt-4 pt-3 border-t border-[#69122A]/12 flex items-center justify-between">
                <span className="text-xs text-[#7C4453]">
                  {activeDeepGift.claimed ? 'Sudah di-claim (rahasia)' : 'Masih tersedia'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleToggleClaim(activeDeepGift)}
                  className={`min-h-[44px] px-4 py-2 rounded-md text-xs font-semibold transition ${
                    activeDeepGift.claimed
                      ? 'border border-[#69122A] text-[#69122A] hover:bg-[#FCE3E9]'
                      : 'bg-[#69122A] text-[#FDF7F5] hover:bg-[#4A0B1C]'
                  }`}
                >
                  {activeDeepGift.claimed ? 'Batal Claim' : 'Claim Hadiah'}
                </button>
              </div>
            </article>
          </section>
        )}

        {currentKey === 'wishes' && (
          <section
            aria-labelledby="wishes-heading"
            className={`w-full max-w-3xl max-h-full overflow-y-auto editorial-scroll pointer-events-auto transition-all duration-700 ${
              panelOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
            }`}
          >
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4 px-1">
              <div>
                <p className="font-editorial italic text-sm text-[#FAD6DF]">Buku Tamu Dinding</p>
                <h2 id="wishes-heading" className="font-hand text-4xl sm:text-5xl font-bold text-[#FDF7F5] leading-none">
                  Love Notes &amp; Wishes &#9825;
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAllWishes(true)}
                  className="min-h-[44px] px-4 py-2 rounded-md bg-[#240610]/94 border border-[#FAD6DF]/35 text-[#FDF7F5] text-xs font-semibold hover:bg-[#69122A] transition"
                >
                  Lihat Semua ({state.wishes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddWish(true)}
                  className="min-h-[44px] px-4 py-2 rounded-md bg-[#F28599] text-[#380917] text-xs font-bold hover:bg-[#FAD6DF] shadow-lg transition"
                >
                  + Tempel Ucapan
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {state.wishes.slice(0, 8).map((w, idx) => {
                const paperClass =
                  w.style === 'burgundy' ? 'note-burgundy' : w.style === 'cream' ? 'note-cream' : 'lined-pink';
                const accentColor = w.style === 'burgundy' ? 'text-[#FAD6DF]' : 'text-[#69122A]';
                return (
                  <article
                    key={w.id}
                    className={`${paperClass} p-3.5 rounded-sm shadow-xl flex flex-col justify-between min-h-[138px]`}
                    style={{ transform: `rotate(${idx % 2 === 0 ? '-1.6deg' : '1.6deg'})` }}
                  >
                    <div>
                      {w.isSample && (
                        <span className="inline-block mb-1 px-2 py-0.5 rounded-sm text-[10px] font-semibold border border-current/25 opacity-80">
                          Contoh
                        </span>
                      )}
                      <p className="font-hand text-[20px] leading-[1.2]">{w.message}</p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-current/15 flex items-center justify-between gap-1">
                      <span className="font-hand font-bold text-lg truncate">{w.author || 'Anonim'}</span>
                      <span className={`${accentColor} shrink-0`}>
                        <StampIcon stamp={w.stamp} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Mini Vinyl Music Player + Spotify Album Embed */}
      <aside
        className="fixed bottom-24 sm:bottom-5 left-4 z-30 flex flex-col items-start gap-2"
        aria-label="Pemutar musik latar"
      >
        {spotifyOpen && (
          <div
            className="w-[320px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#240610]/96 border border-[#FAD6DF]/30 shadow-2xl p-2.5 space-y-2"
            role="region"
            aria-label="Pemutar Album Spotify After Hours"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#FDF7F5] truncate">The Weeknd · After Hours</p>
                <p className="text-[10px] text-[#FAD6DF]/75 truncate">Album Spotify · Late Night Edit</p>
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
                  onClick={() => setSpotifyOpen(false)}
                  aria-label="Tutup pemutar Spotify"
                  className="w-6 h-6 rounded text-xs text-[#FDF7F5] hover:bg-[#69122A] flex items-center justify-center transition"
                >
                  ×
                </button>
              </div>
            </div>
            <iframe
              title="Spotify Embed: The Weeknd - After Hours"
              src={SPOTIFY_EMBED_URL}
              width="100%"
              height="352"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block w-full rounded-lg border-0 bg-[#160409]"
            />
          </div>
        )}

        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#240610]/94 border border-[#FAD6DF]/30 shadow-xl">
          <button
            type="button"
            onClick={toggleBgm}
            aria-pressed={bgmPlaying}
            aria-label="Putar atau jeda musik latar"
            className="w-11 h-11 rounded-full bg-[#160409] border-2 border-[#F28599] flex items-center justify-center relative shrink-0 hover:scale-105 transition"
          >
            <span
              className={`vinyl-disc ${bgmPlaying ? 'spinning' : ''} w-8 h-8 rounded-full flex items-center justify-center`}
              style={{
                background:
                  'repeating-radial-gradient(circle, #22060E 0px, #22060E 2px, #3E0B1A 3px, #22060E 4px)',
              }}
            >
              <span className="w-3 h-3 rounded-full bg-[#F28599] border border-[#FDF7F5]" />
            </span>
          </button>
          <div className="hidden md:block pr-1">
            <p className="text-[11px] font-semibold text-[#FDF7F5] leading-tight">After Hours Cherry Vinyl</p>
            <p className="text-[10px] text-[#FAD6DF]/85">{bgmPlaying ? 'Musik menyala (klik jeda)' : 'Musik mati (klik putar)'}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !spotifyOpen;
              if (next && bgmPlaying) {
                audioRef.current?.stopBgm();
                setBgmPlaying(false);
              }
              setSpotifyOpen(next);
            }}
            aria-expanded={spotifyOpen}
            aria-label="Buka atau tutup album Spotify After Hours"
            className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition shrink-0 ${
              spotifyOpen
                ? 'bg-[#69122A] text-[#FDF7F5] border-[#F28599]'
                : 'bg-[#160409]/80 text-[#FAD6DF] border-[#FAD6DF]/30 hover:bg-[#69122A]/80'
            }`}
          >
            Spotify
          </button>
        </div>
      </aside>

      {/* Bottom Camera Navigation Dock (Semantic Footer Landmark, 2 of 2 allowed blur surfaces under R-10) */}
      <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[95vw]">
        <nav
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2A0813]/88 backdrop-blur-md border border-[#FAD6DF]/30 shadow-2xl overflow-x-auto"
          aria-label="Navigasi ruangan"
        >
          <button
            type="button"
            onClick={() => {
              const idx = Math.max(0, ZONE_ORDER.indexOf(baseZone as (typeof ZONE_ORDER)[number]));
              goToView(ZONE_ORDER[(idx - 1 + ZONE_ORDER.length) % ZONE_ORDER.length]);
            }}
            className="h-11 w-11 rounded-md text-[#FDF7F5] hover:bg-[#69122A] flex items-center justify-center shrink-0 transition"
            aria-label="Zona sebelumnya"
          >
            <ChevronLeftIcon />
          </button>

          <div className="flex items-center gap-1">
            {(
              [
                ['overview', 'Overview'],
                ['hero', 'Hero'],
                ['gallery', 'Galeri'],
                ['monologue', 'Buku'],
                ['gifts', 'Wishlist'],
                ['wishes', 'Ucapan'],
              ] as const
            ).map(([zone, label]) => {
              const active = baseZone === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => goToView(zone)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 h-11 rounded-md text-xs font-semibold whitespace-nowrap transition ${
                    active ? 'bg-[#F28599] text-[#380917] font-bold shadow' : 'text-[#FDF7F5] hover:bg-[#69122A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const idx = Math.max(0, ZONE_ORDER.indexOf(baseZone as (typeof ZONE_ORDER)[number]));
              goToView(ZONE_ORDER[(idx + 1) % ZONE_ORDER.length]);
            }}
            className="h-11 w-11 rounded-md text-[#FDF7F5] hover:bg-[#69122A] flex items-center justify-center shrink-0 transition"
            aria-label="Zona berikutnya"
          >
            <ChevronRightIcon />
          </button>
        </nav>
      </footer>

      {/* Modals & Owner Studio */}
      <AddWishModal
        open={showAddWish}
        submitting={busy}
        onClose={() => setShowAddWish(false)}
        onSubmit={handleAddWish}
      />
      <AllWishesModal open={showAllWishes} wishes={state.wishes} onClose={() => setShowAllWishes(false)} />

      {showLoginModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18040A]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-login-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLoginModal(false);
          }}
        >
          <div className="w-full max-w-sm bg-[#FDF7F5] border border-[#69122A]/25 rounded-md p-6 shadow-2xl text-[#4A0B1C]">
            <div className="flex items-center justify-between mb-3">
              <h3 id="owner-login-title" className="font-hand text-3xl font-bold text-[#69122A]">
                Owner Studio Login
              </h3>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="w-11 h-11 rounded-md text-[#69122A] hover:bg-[#FCE3E9] flex items-center justify-center text-xl"
                aria-label="Tutup"
              >
                &times;
              </button>
            </div>
            <p className="text-xs text-[#7C4453] mb-4">
              {supabaseLive
                ? 'Masuk dengan akun pemilik Supabase untuk mengedit konten ruangan.'
                : serverInitialized
                  ? 'Masuk dengan email dan kata sandi pemilik yang dibuat saat inisialisasi.'
                  : 'Ruang belum diinisialisasi. Buka /init terlebih dahulu untuk membuat akun pemilik dan menghapus preset.'}
            </p>
            <form onSubmit={handleOwnerLogin} className="space-y-3.5">
              <div>
                <label htmlFor="owner-email" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Email Pemilik
                </label>
                <input
                  id="owner-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm"
                />
              </div>
              <div>
                <label htmlFor="owner-pass" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Kata Sandi
                </label>
                <input
                  id="owner-pass"
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm"
                />
              </div>
              {loginError && (
                <p role="alert" className="text-xs font-semibold text-[#69122A]">
                  {loginError}
                </p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C]"
              >
                {busy ? 'Memeriksa...' : 'Masuk ke Studio'}
              </button>
            </form>
          </div>
        </div>
      )}

      <OwnerStudioDrawer
        open={showStudioDrawer}
        isSupabaseLive={supabaseLive}
        state={state}
        busy={busy}
        onClose={() => setShowStudioDrawer(false)}
        onLogout={async () => {
          if (supabaseLive) {
            await createClient()?.auth.signOut();
          } else {
            await fetch('/api/auth/logout', { method: 'POST' });
          }
          setIsOwner(false);
          setShowStudioDrawer(false);
          showToast('Keluar dari Owner Studio.');
        }}
        onSaveHero={async (hero, file) => {
          setBusy(true);
          try {
            const photoUrl = file ? await uploadMedia(file) : hero.photo;
            const updatedHero = { ...hero, photo: photoUrl };
            if (supabaseLive) {
              const { error } = await createClient()!.from('board_config').upsert({
                id: 'main',
                chapter: updatedHero.chapter,
                title: updatedHero.title,
                date_meta: updatedHero.dateMeta,
                subtitle: updatedHero.subtitle,
                hero_photo_url: updatedHero.photo,
                hero_caption: updatedHero.caption,
                monologue_date: state.monologue.date,
                monologue_title: state.monologue.title,
                monologue_paragraphs: state.monologue.paragraphs,
                monologue_signature: state.monologue.signature,
              });
              if (error) throw error;
            }
            setState((prev) => {
              const next = { ...prev, hero: updatedHero };
              if (!supabaseLive) persistServerBoard(next);
              return next;
            });
            showToast('Perubahan Hero tersimpan.');
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan Hero.');
          } finally {
            setBusy(false);
          }
        }}
        onSaveMonologue={async (monologue) => {
          setBusy(true);
          try {
            if (supabaseLive) {
              const { error } = await createClient()!.from('board_config').upsert({
                id: 'main',
                chapter: state.hero.chapter,
                title: state.hero.title,
                date_meta: state.hero.dateMeta,
                subtitle: state.hero.subtitle,
                hero_photo_url: state.hero.photo,
                hero_caption: state.hero.caption,
                monologue_date: monologue.date,
                monologue_title: monologue.title,
                monologue_paragraphs: monologue.paragraphs,
                monologue_signature: monologue.signature,
              });
              if (error) throw error;
            }
            setState((prev) => {
              const next = { ...prev, monologue };
              if (!supabaseLive) persistServerBoard(next);
              return next;
            });
            showToast('Buku Monolog diperbarui.');
          } catch {
            setErrorMsg('Gagal menyimpan Buku Monolog.');
          } finally {
            setBusy(false);
          }
        }}
        onAddPhoto={async (caption, file) => {
          setBusy(true);
          try {
            const url = await uploadMedia(file);
            if (supabaseLive) {
              const { data, error } = await createClient()!
                .from('gallery_items')
                .insert({ photo_url: url, caption, tilt_deg: '-1.5deg', sort_order: state.gallery.length })
                .select()
                .single();
              if (error) throw error;
              setState((prev) => ({
                ...prev,
                gallery: [...prev.gallery, { id: data.id, src: data.photo_url, caption: data.caption, tilt: data.tilt_deg }],
              }));
            } else {
              setState((prev) => {
                const next = {
                  ...prev,
                  gallery: [...prev.gallery, { id: `gal-${Date.now()}`, src: url, caption, tilt: '-1.5deg' }],
                };
                persistServerBoard(next);
                return next;
              });
            }
            showToast('Foto ditambahkan ke galeri.');
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
          } finally {
            setBusy(false);
          }
        }}
        onDeletePhoto={async (id) => {
          setBusy(true);
          try {
            if (supabaseLive) {
              const { error } = await createClient()!.from('gallery_items').delete().eq('id', id);
              if (error) throw error;
            }
            setState((prev) => {
              const next = { ...prev, gallery: prev.gallery.filter((g) => g.id !== id) };
              if (!supabaseLive) persistServerBoard(next);
              return next;
            });
            showToast('Foto dihapus.');
          } catch {
            setErrorMsg('Gagal menghapus foto.');
          } finally {
            setBusy(false);
          }
        }}
        onAddGift={async ({ name, note, url, file }) => {
          setBusy(true);
          try {
            const photoUrl = await uploadMedia(file);
            if (supabaseLive) {
              const { data, error } = await createClient()!
                .from('gift_items')
                .insert({ name, note, store_url: url, photo_url: photoUrl, is_claimed: false })
                .select()
                .single();
              if (error) throw error;
              setState((prev) => ({
                ...prev,
                gifts: [
                  { id: data.id, name: data.name, note: data.note, url: data.store_url, photo: data.photo_url, claimed: false },
                  ...prev.gifts,
                ],
              }));
            } else {
              setState((prev) => {
                const next = {
                  ...prev,
                  gifts: [{ id: `gift-${Date.now()}`, name, note, url, photo: photoUrl, claimed: false }, ...prev.gifts],
                };
                persistServerBoard(next);
                return next;
              });
            }
            showToast('Item wishlist ditambahkan.');
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Gagal menambah item wishlist.');
          } finally {
            setBusy(false);
          }
        }}
        onDeleteGift={async (id) => {
          setBusy(true);
          try {
            if (supabaseLive) {
              const { error } = await createClient()!.from('gift_items').delete().eq('id', id);
              if (error) throw error;
            }
            setState((prev) => {
              const next = { ...prev, gifts: prev.gifts.filter((g) => g.id !== id) };
              if (!supabaseLive) persistServerBoard(next);
              return next;
            });
            showToast('Item wishlist dihapus.');
          } catch {
            setErrorMsg('Gagal menghapus item wishlist.');
          } finally {
            setBusy(false);
          }
        }}
        onDeleteWish={async (id) => {
          setBusy(true);
          try {
            if (supabaseLive) {
              const { error } = await createClient()!.from('wishes').delete().eq('id', id);
              if (error) throw error;
            }
            setState((prev) => {
              const next = { ...prev, wishes: prev.wishes.filter((w) => w.id !== id) };
              if (!supabaseLive) persistServerBoard(next);
              return next;
            });
            showToast('Ucapan dihapus.');
          } catch {
            setErrorMsg('Gagal menghapus ucapan.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
