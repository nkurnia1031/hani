'use client';

import { useState } from 'react';
import { StampIcon } from './Icons';
import type { DoodleStamp, PaperStyle, WishItem } from '@/types/board';

interface AddWishModalProps {
  open: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { author: string; message: string; style: PaperStyle; stamp: DoodleStamp }) => Promise<void>;
}

export function AddWishModal({ open, submitting, onClose, onSubmit }: AddWishModalProps) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [style, setStyle] = useState<PaperStyle>('blush');
  const [stamp, setStamp] = useState<DoodleStamp>('cherry');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    await onSubmit({
      author: author.trim() || 'Anonim',
      message: message.trim(),
      style,
      stamp,
    });
    setAuthor('');
    setMessage('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18040A]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-wish-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#FDF7F5] border border-[#69122A]/25 rounded-md p-6 shadow-2xl text-[#4A0B1C]">
        <div className="flex items-center justify-between mb-4">
          <h3 id="add-wish-title" className="font-hand text-3xl font-bold text-[#69122A]">
            Tempel Love Note &#9825;
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-md text-[#69122A] hover:bg-[#FCE3E9] flex items-center justify-center text-xl"
            aria-label="Tutup"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="wish-author-input" className="block text-xs font-semibold text-[#69122A] mb-1">
              Nama kamu (opsional, kosongkan untuk Anonim)
            </label>
            <input
              id="wish-author-input"
              type="text"
              maxLength={40}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Mis. Sahabat kampus"
              className="w-full px-3.5 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm text-[#4A0B1C]"
            />
          </div>

          <div>
            <label htmlFor="wish-message-input" className="block text-xs font-semibold text-[#69122A] mb-1">
              Ucapan &amp; doa terbaikmu
            </label>
            <textarea
              id="wish-message-input"
              rows={3}
              maxLength={240}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis pesan hangatmu untuk Hani di sini..."
              className="w-full px-3.5 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm text-[#4A0B1C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wish-style-select" className="block text-xs font-semibold text-[#69122A] mb-1">
                Kertas Catatan
              </label>
              <select
                id="wish-style-select"
                value={style}
                onChange={(e) => setStyle(e.target.value as PaperStyle)}
                className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm text-[#4A0B1C]"
              >
                <option value="blush">Blush Lined Pink</option>
                <option value="burgundy">Deep Burgundy</option>
                <option value="cream">Warm Cream</option>
              </select>
            </div>
            <div>
              <label htmlFor="wish-stamp-select" className="block text-xs font-semibold text-[#69122A] mb-1">
                Doodle Kecil
              </label>
              <select
                id="wish-stamp-select"
                value={stamp}
                onChange={(e) => setStamp(e.target.value as DoodleStamp)}
                className="w-full px-3 py-2.5 rounded-sm bg-white border border-[#69122A]/25 text-sm text-[#4A0B1C]"
              >
                <option value="cherry">Cherry</option>
                <option value="bow">Ribbon Bow</option>
                <option value="champagne">Toast</option>
                <option value="heart">Heart</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-md border border-[#69122A]/30 text-xs font-semibold text-[#69122A] hover:bg-[#FCE3E9]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C]"
            >
              {submitting ? 'Menyimpan...' : 'Tempel ke Dinding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AllWishesModalProps {
  open: boolean;
  wishes: WishItem[];
  onClose: () => void;
}

export function AllWishesModal({ open, wishes, onClose }: AllWishesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18040A]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-wishes-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col bg-[#FDF7F5] border border-[#69122A]/25 rounded-md p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#69122A]/15 pb-3 mb-4">
          <h3 id="all-wishes-title" className="font-hand text-3xl font-bold text-[#69122A]">
            Semua Love Notes &#9825;
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-md text-[#69122A] hover:bg-[#FCE3E9] flex items-center justify-center text-xl"
            aria-label="Tutup"
          >
            &times;
          </button>
        </div>

        <div className="editorial-scroll overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 pr-1">
          {wishes.length === 0 ? (
            <p className="col-span-2 text-sm text-[#7C4453] py-6 text-center">Belum ada ucapan tersimpan.</p>
          ) : (
            wishes.map((w, idx) => {
              const paperClass =
                w.style === 'burgundy' ? 'note-burgundy' : w.style === 'cream' ? 'note-cream' : 'lined-pink';
              const accentColor = w.style === 'burgundy' ? 'text-[#FAD6DF]' : 'text-[#69122A]';
              return (
                <article
                  key={w.id}
                  className={`${paperClass} p-3.5 rounded-sm shadow-md flex flex-col justify-between min-h-[132px]`}
                  style={{ transform: `rotate(${idx % 2 === 0 ? '-1.2deg' : '1.2deg'})` }}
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
            })
          )}
        </div>
      </div>
    </div>
  );
}
