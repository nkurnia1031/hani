import type { BoardState } from '@/types/board';

export const STORAGE_KEY = 'cherry_hani_ch23_nextjs_v1';

export const DEFAULT_BOARD_STATE: BoardState = {
  hero: {
    chapter: 'Chapter 23',
    title: 'The Hani Edit',
    dateMeta: 'Edisi 23, 27 Januari 2027',
    subtitle:
      'Iced Americano tanpa gula, Little Stranger, Lights Out, The Maddest Obsession, Abnormal Child Psychology (Mash & Wolfe), DSM-5-TR, playlist The Weeknd, dan standar yang tidak bisa dinegosiasi. Selamat datang di sudut kota malamku: jelajahi kolase dinding, buka jurnal psikologi di meja, atau intip wishlist tahun ini.',
    photo: '/assets/hero-books-iced-americano.webp',
    caption: 'Iced Americano & Goddess Energy',
  },
  monologue: {
    date: '27 Januari 2027',
    title: 'Membaca Pikiran, Menjaga Batas, Memilih Diri Sendiri',
    paragraphs: [
      'Belajar psikologi dan tenggelam di novel dark romance mengajariku satu hal tajam: kita tidak perlu mengecilkan diri demi kenyamanan siapa pun. Di usia 23 ini, aku memilih Iced Americano yang dingin dan pekat, musik The Weeknd larut malam, dan standar setinggi gedung pencakar langit di luar jendela.',
      'Laki-laki itu opsional, tapi ketenangan batin dan ambisiku tidak pernah bisa ditawar. Terima kasih sudah hadir di lingkaran terdekatku dan merayakan babak baru yang lebih berani, lebih spicy, dan sepenuhnya milikku.',
    ],
    signature: 'Hani',
    voiceNoteUrl: null,
  },
  gallery: [
    {
      id: 'gal-1',
      src: '/assets/hero-books-iced-americano.webp',
      caption: 'Iced Americano, Little Stranger & DSM-5-TR',
      tilt: '-2.5deg',
    },
    {
      id: 'gal-2',
      src: '/assets/vinyl-turntable.webp',
      caption: 'The Weeknd After Hours Vinyl',
      tilt: '2deg',
    },
    {
      id: 'gal-3',
      src: '/assets/perfume-cherry-noir.webp',
      caption: 'Spicy Cherry Noir Scent',
      tilt: '-1.5deg',
    },
    {
      id: 'gal-4',
      src: '/assets/heels-crimson-satin.webp',
      caption: 'Skyscraper Baddie Heels',
      tilt: '2.5deg',
    },
  ],
  gifts: [
    {
      id: 'gift-1',
      name: 'The Weeknd: After Hours Cherry Vinyl & Turntable',
      note: 'Matte black & brushed gold, edisi kolektor',
      url: 'https://www.audio-technica.com',
      photo: '/assets/vinyl-turntable.webp',
      claimed: false,
    },
    {
      id: 'gift-2',
      name: 'Dark Romance Collector Set (Little Stranger & Lights Out)',
      note: 'Hardcover collector edition + metal bookmark',
      url: 'https://www.barnesandnoble.com',
      photo: '/assets/hero-books-iced-americano.webp',
      claimed: true,
    },
    {
      id: 'gift-3',
      name: 'Spicy Cherry Noir Eau de Parfum',
      note: '50ml, notes black cherry, smoked amber & espresso',
      url: 'https://www.sephora.com',
      photo: '/assets/perfume-cherry-noir.webp',
      claimed: false,
    },
    {
      id: 'gift-4',
      name: 'Crimson Satin Stiletto Slingbacks',
      note: 'Size EU 38, sharp pointed toe',
      url: 'https://www.net-a-porter.com',
      photo: '/assets/heels-crimson-satin.webp',
      claimed: false,
    },
  ],
  wishes: [
    {
      id: 'w-1',
      author: 'Contoh Ucapan 1',
      isSample: true,
      message:
        'Goddess energy only! Selamat 23, makin tajam baca red flag dan makin bersinar di atas gedung pencakar langit.',
      style: 'blush',
      stamp: 'cherry',
    },
    {
      id: 'w-2',
      author: 'Contoh Ucapan 2',
      isSample: true,
      message:
        'Men are optional, Iced Americano is mandatory. Happy birthday untuk feminist baddie favoritku!',
      style: 'burgundy',
      stamp: 'champagne',
    },
    {
      id: 'w-3',
      author: 'Contoh Ucapan 3',
      isSample: true,
      message:
        'Vibe After Hours plus dark romance ini kamu banget. Stay spicy, stay untamed!',
      style: 'cream',
      stamp: 'bow',
    },
    {
      id: 'w-4',
      author: 'Anonim (Contoh)',
      isSample: true,
      message:
        'Satu item wishlist sudah ku-claim ya. Nikmati Iced Americano-mu sambil tunggu paketnya!',
      style: 'blush',
      stamp: 'heart',
    },
  ],
};

export const EMPTY_BOARD_STATE: BoardState = {
  hero: {
    chapter: 'Chapter 23',
    title: 'Ruang Baru',
    dateMeta: '',
    subtitle: '',
    photo: '',
    caption: '',
  },
  monologue: {
    date: '',
    title: 'Jurnal Baru',
    paragraphs: [],
    signature: '',
    voiceNoteUrl: null,
  },
  gallery: [],
  gifts: [],
  wishes: [],
};
