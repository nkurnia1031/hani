import type { CameraViewKey, OrientationMode, ZoneKey } from '@/types/board';

export const ZONE_ORDER: ZoneKey[] = [
  'overview',
  'hero',
  'gallery',
  'monologue',
  'gifts',
  'wishes',
];

export const SCENE_ASSETS: Record<OrientationMode, string> = {
  landscape: '/assets/room-desktop-16x9.webp',
  portrait: '/assets/room-mobile-9x16.webp',
};

export const HOTSPOT_POS: Record<OrientationMode, Record<Exclude<ZoneKey, 'overview'>, { left: string; top: string }>> = {
  landscape: {
    hero:      { left: '49%', top: '60%' },
    gallery:   { left: '65%', top: '34%' },
    wishes:    { left: '86%', top: '27%' },
    monologue: { left: '55%', top: '84%' },
    gifts:     { left: '83%', top: '77%' },
  },
  portrait: {
    hero:      { left: '44%', top: '64%' },
    gallery:   { left: '65%', top: '41%' },
    wishes:    { left: '83%', top: '34%' },
    monologue: { left: '53%', top: '83%' },
    gifts:     { left: '78%', top: '75%' },
  },
};

export interface CameraViewConfig {
  ox: number;
  oy: number;
  scale: number;
  parent: CameraViewKey | null;
  backLabel?: string;
}

export const CAMERA_VIEWS_BY_MODE: Record<OrientationMode, Record<CameraViewKey, CameraViewConfig>> = {
  landscape: {
    overview:         { ox: 50, oy: 50, scale: 1.0,  parent: null },
    hero:             { ox: 48, oy: 69, scale: 1.68, parent: 'overview',  backLabel: 'Overview' },
    gallery:          { ox: 65, oy: 34, scale: 1.72, parent: 'overview',  backLabel: 'Overview' },
    'gallery-deep':   { ox: 66, oy: 33, scale: 2.15, parent: 'gallery',   backLabel: 'Kembali ke Galeri' },
    monologue:        { ox: 55, oy: 88, scale: 1.85, parent: 'overview',  backLabel: 'Overview' },
    'monologue-deep': { ox: 55, oy: 90, scale: 2.25, parent: 'monologue', backLabel: 'Kembali ke Buku' },
    gifts:            { ox: 77, oy: 78, scale: 1.75, parent: 'overview',  backLabel: 'Overview' },
    'gift-deep':      { ox: 78, oy: 79, scale: 2.18, parent: 'gifts',     backLabel: 'Kembali ke Wishlist' },
    wishes:           { ox: 84, oy: 36, scale: 1.72, parent: 'overview',  backLabel: 'Overview' },
  },
  portrait: {
    overview:         { ox: 50, oy: 50, scale: 1.0,  parent: null },
    hero:             { ox: 45, oy: 68, scale: 1.58, parent: 'overview',  backLabel: 'Overview' },
    gallery:          { ox: 68, oy: 42, scale: 1.62, parent: 'overview',  backLabel: 'Overview' },
    'gallery-deep':   { ox: 68, oy: 40, scale: 1.98, parent: 'gallery',   backLabel: 'Kembali ke Galeri' },
    monologue:        { ox: 53, oy: 84, scale: 1.68, parent: 'overview',  backLabel: 'Overview' },
    'monologue-deep': { ox: 53, oy: 85, scale: 2.02, parent: 'monologue', backLabel: 'Kembali ke Buku' },
    gifts:            { ox: 76, oy: 76, scale: 1.62, parent: 'overview',  backLabel: 'Overview' },
    'gift-deep':      { ox: 76, oy: 77, scale: 1.98, parent: 'gifts',     backLabel: 'Kembali ke Wishlist' },
    wishes:           { ox: 80, oy: 35, scale: 1.62, parent: 'overview',  backLabel: 'Overview' },
  },
};
