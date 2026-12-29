'use client';

import { useEffect, useState } from 'react';
import type { BoardState } from '@/types/board';

interface OwnerStudioDrawerProps {
  open: boolean;
  isSupabaseLive: boolean;
  state: BoardState;
  busy: boolean;
  onClose: () => void;
  onLogout: () => Promise<void>;
  onSaveHero: (hero: BoardState['hero'], file: File | null) => Promise<void>;
  onSaveMonologue: (monologue: BoardState['monologue']) => Promise<void>;
  onAddPhoto: (caption: string, file: File) => Promise<void>;
  onDeletePhoto: (id: string) => Promise<void>;
  onAddGift: (payload: { name: string; note: string; url: string; file: File }) => Promise<void>;
  onDeleteGift: (id: string) => Promise<void>;
  onDeleteWish: (id: string) => Promise<void>;
}

type TabKey = 'hero' | 'monologue' | 'gallery' | 'gifts' | 'wishes';

export default function OwnerStudioDrawer({
  open,
  isSupabaseLive,
  state,
  busy,
  onClose,
  onLogout,
  onSaveHero,
  onSaveMonologue,
  onAddPhoto,
  onDeletePhoto,
  onAddGift,
  onDeleteGift,
  onDeleteWish,
}: OwnerStudioDrawerProps) {
  const [tab, setTab] = useState<TabKey>('hero');
  const [chapter, setChapter] = useState(state.hero.chapter);
  const [title, setTitle] = useState(state.hero.title);
  const [dateMeta, setDateMeta] = useState(state.hero.dateMeta);
  const [subtitle, setSubtitle] = useState(state.hero.subtitle);
  const [heroFile, setHeroFile] = useState<File | null>(null);

  const [monoTitle, setMonoTitle] = useState(state.monologue.title);
  const [monoBody, setMonoBody] = useState(state.monologue.paragraphs.join('\n\n'));
  const [monoSign, setMonoSign] = useState(state.monologue.signature);

  const [photoCaption, setPhotoCaption] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const [giftName, setGiftName] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [giftUrl, setGiftUrl] = useState('');
  const [giftFile, setGiftFile] = useState<File | null>(null);

  useEffect(() => {
    if (!open) return;
    setChapter(state.hero.chapter);
    setTitle(state.hero.title);
    setDateMeta(state.hero.dateMeta);
    setSubtitle(state.hero.subtitle);
    setMonoTitle(state.monologue.title);
    setMonoBody(state.monologue.paragraphs.join('\n\n'));
    setMonoSign(state.monologue.signature);
  }, [open, state.hero, state.monologue]);

  if (!open) return null;

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'hero', label: 'Hero' },
    { id: 'monologue', label: 'Buku' },
    { id: 'gallery', label: 'Galeri' },
    { id: 'gifts', label: 'Wishlist' },
    { id: 'wishes', label: 'Ucapan' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18040A]/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md h-full bg-[#FDF7F5] border-l border-[#69122A]/25 flex flex-col shadow-2xl text-[#4A0B1C]">
        <div className="p-5 border-b border-[#69122A]/15 flex items-center justify-between bg-[#FCE3E9]/70">
          <div>
            <p className="font-editorial italic text-sm font-semibold text-[#69122A]">
              Studio Pemilik ({isSupabaseLive ? 'Supabase Live' : 'Mode Demo Lokal'})
            </p>
            <h3 id="studio-drawer-title" className="font-hand text-3xl font-bold text-[#69122A] leading-none">
              Kelola Ruangmu
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onLogout()}
              className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#69122A]/30 text-xs font-semibold text-[#69122A] hover:bg-[#FAD6DF]"
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-md text-[#69122A] hover:bg-[#FAD6DF] flex items-center justify-center text-xl"
              aria-label="Tutup"
            >
              &times;
            </button>
          </div>
        </div>

        <div className="flex border-b border-[#69122A]/15 px-3 gap-1 bg-white overflow-x-auto" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 whitespace-nowrap ${
                tab === t.id ? 'border-[#69122A] text-[#69122A]' : 'border-transparent text-[#7C4453]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto editorial-scroll p-5 space-y-5">
          {tab === 'hero' && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="st-chapter" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Baris Babak / Usia
                </label>
                <input id="st-chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-title" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Judul Utama
                </label>
                <input id="st-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-date" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Label Edisi &amp; Tanggal
                </label>
                <input id="st-date" value={dateMeta} onChange={(e) => setDateMeta(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-sub" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Sambutan Singkat
                </label>
                <textarea id="st-sub" rows={3} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-photo" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Ganti Foto Utama
                </label>
                <input id="st-photo" type="file" accept="image/*" onChange={(e) => setHeroFile(e.target.files?.[0] ?? null)} className="w-full text-xs text-[#69122A]" />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onSaveHero(
                    { ...state.hero, chapter, title, dateMeta, subtitle },
                    heroFile
                  )
                }
                className="w-full min-h-[44px] py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C]"
              >
                {busy ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          )}

          {tab === 'monologue' && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="st-mono-title" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Judul Monolog di Buku
                </label>
                <input id="st-mono-title" value={monoTitle} onChange={(e) => setMonoTitle(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-mono-body" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Isi Surat (pisahkan paragraf dengan baris kosong)
                </label>
                <textarea id="st-mono-body" rows={7} value={monoBody} onChange={(e) => setMonoBody(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <div>
                <label htmlFor="st-mono-sign" className="block text-xs font-semibold text-[#69122A] mb-1">
                  Tanda Tangan
                </label>
                <input id="st-mono-sign" value={monoSign} onChange={(e) => setMonoSign(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onSaveMonologue({
                    ...state.monologue,
                    title: monoTitle,
                    paragraphs: monoBody
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                    signature: monoSign,
                  })
                }
                className="w-full min-h-[44px] py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C]"
              >
                {busy ? 'Menyimpan...' : 'Simpan Buku Monolog'}
              </button>
            </div>
          )}

          {tab === 'gallery' && (
            <div className="space-y-4">
              <form
                className="p-3.5 rounded-sm bg-[#FCE3E9]/60 border border-[#69122A]/15 space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!photoFile || !photoCaption.trim()) return;
                  void onAddPhoto(photoCaption.trim(), photoFile).then(() => {
                    setPhotoCaption('');
                    setPhotoFile(null);
                  });
                }}
              >
                <p className="text-xs font-bold text-[#69122A]">Tambah Polaroid ke Dinding</p>
                <input
                  type="text"
                  required
                  placeholder="Caption foto"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm"
                />
                <input type="file" accept="image/*" required onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} className="w-full text-xs" />
                <button type="submit" disabled={busy} className="w-full min-h-[44px] rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold">
                  {busy ? 'Mengunggah...' : 'Tambah ke Galeri'}
                </button>
              </form>

              <div className="space-y-2">
                {state.gallery.map((g) => (
                  <div key={g.id} className="flex items-center justify-between gap-3 p-2.5 rounded-sm bg-white border border-[#69122A]/15">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={g.src} alt={g.caption} width={44} height={44} className="w-11 h-11 object-cover rounded-sm shrink-0" />
                      <p className="text-xs font-medium text-[#4A0B1C] truncate">{g.caption}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeletePhoto(g.id)}
                      className="min-h-[44px] px-3.5 py-2 rounded-md text-xs font-semibold border border-[#69122A]/30 text-[#69122A] hover:bg-[#FCE3E9] shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'gifts' && (
            <div className="space-y-4">
              <form
                className="p-3.5 rounded-sm bg-[#FCE3E9]/60 border border-[#69122A]/15 space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!giftFile || !giftName.trim() || !giftUrl.trim()) return;
                  void onAddGift({ name: giftName.trim(), note: giftNote.trim(), url: giftUrl.trim(), file: giftFile }).then(() => {
                    setGiftName('');
                    setGiftNote('');
                    setGiftUrl('');
                    setGiftFile(null);
                  });
                }}
              >
                <p className="text-xs font-bold text-[#69122A]">Tambah Item Wishlist (1 Foto Saja)</p>
                <input type="text" required placeholder="Nama barang" value={giftName} onChange={(e) => setGiftName(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
                <input type="text" placeholder="Catatan singkat (warna / ukuran)" value={giftNote} onChange={(e) => setGiftNote(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
                <input type="url" required placeholder="https://link-toko.com/..." value={giftUrl} onChange={(e) => setGiftUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm" />
                <input type="file" accept="image/*" required onChange={(e) => setGiftFile(e.target.files?.[0] ?? null)} className="w-full text-xs" />
                <button type="submit" disabled={busy} className="w-full min-h-[44px] rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold">
                  {busy ? 'Mengunggah...' : 'Tambah ke Wishlist'}
                </button>
              </form>

              <div className="space-y-2">
                {state.gifts.map((gift) => (
                  <div key={gift.id} className="flex items-center justify-between gap-3 p-2.5 rounded-sm bg-white border border-[#69122A]/15">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={gift.photo} alt={gift.name} width={44} height={44} className="w-11 h-11 object-cover rounded-sm shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#4A0B1C] truncate">{gift.name}</p>
                        <p className="text-[11px] text-[#7C4453]">{gift.claimed ? 'Status: Claimed' : 'Status: Tersedia'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteGift(gift.id)}
                      className="min-h-[44px] px-3.5 py-2 rounded-md text-xs font-semibold border border-[#69122A]/30 text-[#69122A] hover:bg-[#FCE3E9] shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'wishes' && (
            <div className="space-y-2">
              {state.wishes.length === 0 ? (
                <p className="text-xs text-[#7C4453]">Belum ada ucapan.</p>
              ) : (
                state.wishes.map((w) => (
                  <div key={w.id} className="flex items-start justify-between gap-3 p-2.5 rounded-sm bg-white border border-[#69122A]/15">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#69122A]">{w.author || 'Anonim'}</p>
                      <p className="text-xs text-[#4A0B1C] mt-0.5">{w.message}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteWish(w.id)}
                      className="min-h-[44px] px-3.5 py-2 rounded-md text-xs font-semibold border border-[#69122A]/30 text-[#69122A] hover:bg-[#FCE3E9] shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
