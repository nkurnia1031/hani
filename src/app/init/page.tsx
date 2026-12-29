'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { STORAGE_KEY } from '@/lib/defaults';

interface InitStatus {
  initialized: boolean;
  isOwner: boolean;
  ownerEmail: string | null;
}

export default function InitPage() {
  const router = useRouter();
  const [status, setStatus] = useState<InitStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial setup / reset form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Owner unlock form (when already initialized & not yet logged in)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadStatus() {
      try {
        const res = await fetch('/api/init', { cache: 'no-store' });
        if (!res.ok) throw new Error('Gagal memeriksa status inisialisasi.');
        const data = (await res.json()) as InitStatus;
        if (!cancelled) {
          setStatus(data);
          if (data.ownerEmail) setEmail(data.ownerEmail);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat halaman /init.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Inisialisasi gagal.');
        return;
      }
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore private browsing localStorage errors.
      }
      router.replace('/?studio=1');
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Login pemilik gagal.');
        return;
      }
      setStatus({ initialized: true, isOwner: true, ownerEmail: data.email ?? loginEmail.trim() });
      setEmail(data.email ?? loginEmail.trim());
      setLoginPassword('');
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#160409] text-[#FDF7F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#FDF7F5] text-[#4A0B1C] border border-[#FAD6DF]/40 shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <p className="font-editorial italic text-xs font-semibold uppercase tracking-[0.18em] text-[#69122A]">
            Initial Setup · Chapter 23
          </p>
          <h1 className="font-hand text-4xl font-bold text-[#69122A] leading-none">
            {status?.initialized ? 'Reset Ruang Pemilik' : 'Inisialisasi Awal'}
          </h1>
          <p className="text-xs text-[#7C4453] leading-relaxed pt-1">
            {loading
              ? 'Memeriksa status ruang...'
              : !status?.initialized
                ? 'Buat email dan kata sandi pemilik pertama. Proses ini akan menghapus seluruh data preset (hero, jurnal, galeri, wishlist, ucapan) agar ruang mulai dari kosong.'
                : status.isOwner
                  ? 'Kamu sudah masuk sebagai pemilik. Mengirim formulir di bawah akan menghapus seluruh data saat ini menjadi kosong dan memperbarui kredensial pemilik.'
                  : 'Ruang sudah diinisialisasi. Masuk sebagai pemilik untuk membuka opsi reset data.'}
          </p>
        </div>

        {!loading && status?.initialized && !status.isOwner && (
          <form onSubmit={handleOwnerUnlock} className="space-y-3.5">
            <div>
              <label htmlFor="unlock-email" className="block text-xs font-semibold text-[#69122A] mb-1">
                Email Pemilik
              </label>
              <input
                id="unlock-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-sm"
              />
            </div>
            <div>
              <label htmlFor="unlock-password" className="block text-xs font-semibold text-[#69122A] mb-1">
                Kata Sandi Pemilik
              </label>
              <input
                id="unlock-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-sm"
              />
            </div>
            {error && (
              <p role="alert" className="text-xs font-semibold text-[#69122A] bg-[#FCE3E9] px-3 py-2 rounded-md">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C] transition disabled:opacity-60"
            >
              {submitting ? 'Memverifikasi...' : 'Masuk sebagai Pemilik'}
            </button>
          </form>
        )}

        {!loading && status !== null && (!status.initialized || status.isOwner) && (
          <form onSubmit={handleInitSubmit} className="space-y-3.5">
            <div className="rounded-md bg-[#FCE3E9]/80 border border-[#69122A]/20 p-3 text-[11px] text-[#69122A] leading-relaxed">
              <strong>Perhatian:</strong> Semua data preset (galeri, wishlist, ucapan, teks hero &amp; jurnal) akan
              dihapus permanen di server dan kamu langsung diarahkan ke <strong>Owner Studio</strong>.
            </div>
            <div>
              <label htmlFor="init-email" className="block text-xs font-semibold text-[#69122A] mb-1">
                Email Pemilik
              </label>
              <input
                id="init-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hani@example.com"
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-sm"
              />
            </div>
            <div>
              <label htmlFor="init-password" className="block text-xs font-semibold text-[#69122A] mb-1">
                Kata Sandi (minimal 8 karakter)
              </label>
              <input
                id="init-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-sm"
              />
            </div>
            <div>
              <label htmlFor="init-confirm-password" className="block text-xs font-semibold text-[#69122A] mb-1">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="init-confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#69122A]/25 text-sm"
              />
            </div>
            {error && (
              <p role="alert" className="text-xs font-semibold text-[#69122A] bg-[#FCE3E9] px-3 py-2 rounded-md">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 rounded-md bg-[#69122A] text-[#FDF7F5] text-xs font-semibold hover:bg-[#4A0B1C] transition disabled:opacity-60"
            >
              {submitting
                ? 'Menyiapkan ruang...'
                : status?.initialized
                  ? 'Reset Semua Data & Simpan Akun'
                  : 'Mulai & Hapus Semua Data Preset'}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-[#69122A]/15 flex items-center justify-between text-xs">
          <Link href="/" className="font-semibold text-[#69122A] hover:underline">
            &larr; Kembali ke Ruang
          </Link>
          {status?.initialized && (
            <span className="text-[11px] text-[#7C4453]">Status: Terinisialisasi</span>
          )}
        </div>
      </div>
    </main>
  );
}
