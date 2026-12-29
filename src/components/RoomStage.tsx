'use client';

import { CAMERA_VIEWS_BY_MODE, HOTSPOT_POS, SCENE_ASSETS } from '@/lib/camera';
import type { CameraViewKey, OrientationMode, ZoneKey } from '@/types/board';

interface RoomStageProps {
  mode: OrientationMode;
  currentKey: CameraViewKey;
  editionLabel: string;
  wishCount: number;
  availGiftCount: number;
  onNavigate: (zone: ZoneKey) => void;
}

export default function RoomStage({
  mode,
  currentKey,
  editionLabel,
  wishCount,
  availGiftCount,
  onNavigate,
}: RoomStageProps) {
  const view = CAMERA_VIEWS_BY_MODE[mode][currentKey];
  const tx = (50 - view.ox).toFixed(2);
  const ty = (50 - view.oy).toFixed(2);
  const isZoomed = currentKey !== 'overview';
  const pos = HOTSPOT_POS[mode];

  const hotspots: Array<{ zone: Exclude<ZoneKey, 'overview'>; label: string; aria: string; primary?: boolean }> = [
    {
      zone: 'hero',
      label: editionLabel,
      aria: `Buka Hero ${editionLabel} di tumpukan buku bermahkota`,
      primary: true,
    },
    { zone: 'gallery', label: 'Galeri Dinding', aria: 'Zoom ke Galeri Foto di dinding' },
    { zone: 'wishes', label: `Love Notes (${wishCount})`, aria: 'Zoom ke Love Notes di dinding kanan' },
    { zone: 'monologue', label: 'Buku Monolog (Meja)', aria: 'Turunkan kamera ke Buku Monolog di meja' },
    {
      zone: 'gifts',
      label: `Wishlist (${availGiftCount} tersedia)`,
      aria: 'Zoom ke Wishlist di sudut parfum dan kotak perhiasan',
    },
  ];

  return (
    <main
      id="stage-viewport"
      className="fixed inset-0 overflow-hidden bg-[#1A070D] flex items-center justify-center"
      aria-label="Ruangan Interaktif Chapter 23"
    >
      <div
        id="scene-camera"
        style={{
          transform: `scale(${view.scale}) translate3d(${tx}%, ${ty}%, 0)`,
        }}
      >
        <img
          src={SCENE_ASSETS[mode]}
          alt="Sudut penthouse malam Cherry Pink dan Burgundy menghadap gedung pencakar langit, lima buku psikologi dan dark romance bermahkota, Iced Americano, tiga foto The Weeknd, serta buku manifestasi di meja"
          width={mode === 'portrait' ? 1152 : 2240}
          height={mode === 'portrait' ? 2048 : 1260}
          fetchPriority="high"
          className="w-full h-full object-cover block select-none pointer-events-none"
        />

        {hotspots.map((spot) => (
          <button
            key={spot.zone}
            type="button"
            onClick={() => onNavigate(spot.zone)}
            style={{ left: pos[spot.zone].left, top: pos[spot.zone].top }}
            aria-label={spot.aria}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-12 min-h-[44px] min-w-[44px] flex items-center gap-2 bg-transparent border-0 p-1.5 transition duration-300 ${
              isZoomed ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <span
              className={`w-3.5 h-3.5 rounded-full bg-[#FFF3D6] border-2 border-[#F28599] shrink-0 ${
                spot.primary ? 'shadow-[0_0_12px_3px_rgba(255,224,170,0.78)]' : ''
              }`}
              aria-hidden="true"
            />
            <span
              className={`px-3 py-1.5 rounded-md bg-[#22060F]/92 border border-[#FAD6DF]/38 text-[#FDF7F5] text-xs font-medium whitespace-nowrap shadow-md hover:bg-[#69122A] hover:border-[#F28599] transition ${
                spot.primary ? 'font-editorial italic text-sm' : ''
              }`}
            >
              {spot.label}
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
