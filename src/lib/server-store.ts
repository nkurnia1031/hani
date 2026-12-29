import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { DEFAULT_BOARD_STATE, EMPTY_BOARD_STATE } from '@/lib/defaults';
import type { BoardState, DoodleStamp, PaperStyle, WishItem } from '@/types/board';

export const OWNER_SESSION_COOKIE = 'hani_owner_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DATA_FILE = process.env.HANI_DATA_FILE || '/app/data/store.json';

interface StoredOwner {
  email: string;
  passwordSalt: string;
  passwordHash: string;
}

export interface PersistedStore {
  initialized: boolean;
  initializedAt: string | null;
  owner: StoredOwner | null;
  sessionSecret: string;
  board: BoardState;
}

let writeQueue: Promise<unknown> = Promise.resolve();

function cloneState(board: BoardState): BoardState {
  return JSON.parse(JSON.stringify(board)) as BoardState;
}

function defaultStore(): PersistedStore {
  return {
    initialized: false,
    initializedAt: null,
    owner: null,
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    board: cloneState(DEFAULT_BOARD_STATE),
  };
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, owner: StoredOwner): boolean {
  const actual = Buffer.from(hashPassword(password, owner.passwordSalt), 'hex');
  const expected = Buffer.from(owner.passwordHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signToken(payload: { email: string; iat: number; exp: number }, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null, store: PersistedStore): string | null {
  if (!token || !store.owner || !store.sessionSecret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', store.sessionSecret).update(encoded).digest('base64url');
  const actualBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.email.toLowerCase() !== store.owner.email.toLowerCase()) {
      return null;
    }
    return store.owner.email;
  } catch {
    return null;
  }
}

export async function readStore(): Promise<PersistedStore> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    if (parsed && typeof parsed === 'object' && parsed.board?.hero) {
      return {
        initialized: Boolean(parsed.initialized),
        initializedAt: parsed.initializedAt ?? null,
        owner: parsed.owner ?? null,
        sessionSecret: parsed.sessionSecret || crypto.randomBytes(32).toString('hex'),
        board: parsed.board,
      };
    }
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return defaultStore();
    }
    throw err;
  }
  throw new Error('Data store server tidak valid atau rusak.');
}

async function writeStoreAtomic(store: PersistedStore): Promise<void> {
  const dir = path.dirname(DATA_FILE);
  await fs.mkdir(dir, { recursive: true });
  const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  await fs.rename(tmpFile, DATA_FILE);
}

function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function normalizeEmail(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function sessionCookieOptions(maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  return {
    name: OWNER_SESSION_COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export async function initializeOwnerAndWipePresets(input: {
  email: string;
  password: string;
  sessionToken?: string | null;
}): Promise<{ ok: true; token: string; board: BoardState; email: string } | { ok: false; status: number; error: string }> {
  const email = normalizeEmail(input.email);
  const password = String(input.password ?? '');
  if (!isValidEmail(email)) {
    return { ok: false, status: 400, error: 'Format email tidak valid.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, status: 400, error: 'Kata sandi minimal 8 karakter (maksimal 128 karakter).' };
  }

  return serialized(async () => {
    const store = await readStore();
    if (store.initialized) {
      const authed = verifySessionToken(input.sessionToken, store);
      if (!authed) {
        return {
          ok: false,
          status: 403,
          error: 'Ruang sudah diinisialisasi. Masuk sebagai pemilik terlebih dahulu untuk mereset ulang.',
        };
      }
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const sessionSecret = crypto.randomBytes(32).toString('hex');
    const emptyBoard = cloneState(EMPTY_BOARD_STATE);
    const updated: PersistedStore = {
      initialized: true,
      initializedAt: new Date().toISOString(),
      owner: {
        email,
        passwordSalt: salt,
        passwordHash: hashPassword(password, salt),
      },
      sessionSecret,
      board: emptyBoard,
    };
    await writeStoreAtomic(updated);
    const now = Date.now();
    const token = signToken({ email, iat: now, exp: now + SESSION_TTL_MS }, sessionSecret);
    return { ok: true, token, board: emptyBoard, email };
  });
}

export async function loginOwner(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; token: string; email: string } | { ok: false; status: number; error: string }> {
  const email = normalizeEmail(input.email);
  const password = String(input.password ?? '');
  const store = await readStore();
  if (!store.initialized || !store.owner) {
    return {
      ok: false,
      status: 409,
      error: 'Ruang belum diinisialisasi. Buka /init terlebih dahulu untuk membuat akun pemilik.',
    };
  }
  if (store.owner.email.toLowerCase() !== email || !verifyPassword(password, store.owner)) {
    return { ok: false, status: 401, error: 'Email atau kata sandi pemilik tidak cocok.' };
  }
  const now = Date.now();
  const token = signToken({ email: store.owner.email, iat: now, exp: now + SESSION_TTL_MS }, store.sessionSecret);
  return { ok: true, token, email: store.owner.email };
}

export async function saveBoardStateAsOwner(
  board: BoardState,
  sessionToken: string | undefined | null
): Promise<{ ok: true; board: BoardState } | { ok: false; status: number; error: string }> {
  return serialized(async () => {
    const store = await readStore();
    if (!store.initialized || !verifySessionToken(sessionToken, store)) {
      return { ok: false, status: 401, error: 'Sesi pemilik tidak valid atau sudah berakhir.' };
    }
    if (!board || typeof board !== 'object' || !board.hero || !board.monologue || !Array.isArray(board.gallery) || !Array.isArray(board.gifts) || !Array.isArray(board.wishes)) {
      return { ok: false, status: 400, error: 'Struktur data board tidak valid.' };
    }
    const next: PersistedStore = { ...store, board };
    await writeStoreAtomic(next);
    return { ok: true, board };
  });
}

export async function addGuestWishToStore(input: {
  author: string;
  message: string;
  style: PaperStyle;
  stamp: DoodleStamp;
}): Promise<{ ok: true; wish: WishItem } | { ok: false; status: number; error: string }> {
  const message = String(input.message ?? '').trim().slice(0, 600);
  const author = String(input.author ?? '').trim().slice(0, 80) || 'Anonim';
  const style: PaperStyle = (['blush', 'burgundy', 'cream'] as const).includes(input.style) ? input.style : 'blush';
  const stamp: DoodleStamp = (['cherry', 'bow', 'champagne', 'heart'] as const).includes(input.stamp)
    ? input.stamp
    : 'cherry';
  if (!message) {
    return { ok: false, status: 400, error: 'Pesan ucapan tidak boleh kosong.' };
  }
  return serialized(async () => {
    const store = await readStore();
    const wish: WishItem = {
      id: `w-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      author,
      message,
      style,
      stamp,
    };
    const next: PersistedStore = {
      ...store,
      board: {
        ...store.board,
        wishes: [wish, ...store.board.wishes].slice(0, 500),
      },
    };
    await writeStoreAtomic(next);
    return { ok: true, wish };
  });
}

export async function toggleGiftClaimInStore(
  giftId: string
): Promise<{ ok: true; claimed: boolean } | { ok: false; status: number; error: string }> {
  return serialized(async () => {
    const store = await readStore();
    const target = store.board.gifts.find((g) => g.id === giftId);
    if (!target) {
      return { ok: false, status: 404, error: 'Hadiah tidak ditemukan.' };
    }
    const nextClaimed = !target.claimed;
    const next: PersistedStore = {
      ...store,
      board: {
        ...store.board,
        gifts: store.board.gifts.map((g) => (g.id === giftId ? { ...g, claimed: nextClaimed } : g)),
      },
    };
    await writeStoreAtomic(next);
    return { ok: true, claimed: nextClaimed };
  });
}
