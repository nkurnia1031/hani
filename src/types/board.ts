export type OrientationMode = 'landscape' | 'portrait';

export type ZoneKey = 'overview' | 'hero' | 'gallery' | 'monologue' | 'gifts' | 'wishes';

export type CameraViewKey =
  | ZoneKey
  | 'gallery-deep'
  | 'monologue-deep'
  | 'gift-deep';

export type PaperStyle = 'blush' | 'burgundy' | 'cream';
export type DoodleStamp = 'cherry' | 'bow' | 'champagne' | 'heart';

export interface HeroConfig {
  chapter: string;
  title: string;
  dateMeta: string;
  subtitle: string;
  photo: string;
  caption: string;
}

export interface MonologueConfig {
  date: string;
  title: string;
  paragraphs: string[];
  signature: string;
  voiceNoteUrl?: string | null;
}

export interface GalleryItem {
  id: string;
  src: string;
  caption: string;
  tilt: string;
}

export interface GiftItem {
  id: string;
  name: string;
  note: string;
  url: string;
  photo: string;
  claimed: boolean;
}

export interface WishItem {
  id: string;
  author: string;
  message: string;
  style: PaperStyle;
  stamp: DoodleStamp;
  isSample?: boolean;
}

export interface BoardState {
  hero: HeroConfig;
  monologue: MonologueConfig;
  gallery: GalleryItem[];
  gifts: GiftItem[];
  wishes: WishItem[];
}
