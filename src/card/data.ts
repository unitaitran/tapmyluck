// Mọi toạ độ tính theo khung thiệp 390x520
export const CARD_W = 390
export const CARD_H = 520

/** trim là phần hình thật (trái, trên, phải, dưới) vì ảnh có viền trong suốt */
export const STICKERS = {
  dao: { name: 'Cành đào', ratio: 0.847, trim: [0.116, 0.137, 0.884, 0.863] },
  mai: { name: 'Cành mai', ratio: 0.847, trim: [0.116, 0.137, 0.884, 0.863] },
  hoadao: { name: 'Hoa đào', ratio: 1.024, trim: [0.121, 0.118, 0.882, 0.884] },
  hoamai: { name: 'Hoa mai', ratio: 1.024, trim: [0.121, 0.118, 0.882, 0.884] },
  thetreo: { name: 'Thẻ treo cành đào', ratio: 1.922, trim: [0.222, 0.118, 0.778, 0.884] },
  lantern: { name: 'Đèn lồng', ratio: 1.173, trim: [0.139, 0.118, 0.864, 0.884] },
  phao: { name: 'Dây pháo', ratio: 1.739, trim: [0.201, 0.116, 0.794, 0.884] },
  lixi: { name: 'Bao lì xì', ratio: 1.336, trim: [0.154, 0.116, 0.846, 0.884] },
  banhchung: { name: 'Bánh chưng', ratio: 1.061, trim: [0.126, 0.116, 0.877, 0.884] },
  duahau: { name: 'Dưa hấu', ratio: 0.835, trim: [0.116, 0.142, 0.882, 0.862] },
  quat: { name: 'Quả quất', ratio: 1.109, trim: [0.131, 0.118, 0.869, 0.884] },
  keo: { name: 'Kẹo Tết', ratio: 0.757, trim: [0.116, 0.156, 0.882, 0.847] },
  quat_giay: { name: 'Quạt giấy', ratio: 0.685, trim: [0.116, 0.169, 0.884, 0.831] },
  may: { name: 'Mây', ratio: 0.633, trim: [0.116, 0.187, 0.884, 0.817] },
  detrang: { name: 'Dê trắng', ratio: 1.692, trim: [0.175, 0.101, 0.829, 0.896] },
  debong: { name: 'Dê bông', ratio: 1.116, trim: [0.122, 0.106, 0.878, 0.894] },
  t_loc: { name: 'Chữ Xin lộc nè', ratio: 0.415, trim: [0.1, 0.24, 0.9, 0.76] },
  t_cmnm: { name: 'Chữ Chúc mừng năm mới', ratio: 0.577, trim: [0.1, 0.172, 0.9, 0.828] },
  t_phat: { name: 'Chữ Phát tài phát lộc', ratio: 0.689, trim: [0.1, 0.148, 0.9, 0.856] },
  t_an: { name: 'Chữ An khang', ratio: 0.388, trim: [0.1, 0.256, 0.9, 0.744] },
  /** Ảnh khách tải lên, không có trong khay */
  photo: { name: 'Ảnh của bạn', ratio: 1, trim: [-0.045, -0.045, 1.045, 1.045] },
} as const
export type StickerKind = keyof typeof STICKERS
export const STICKER_KINDS = (Object.keys(STICKERS) as StickerKind[]).filter((k) => k !== 'photo')

/** Các hình cắt ảnh, vẽ trong ô 100x100 */
export const SHAPES = {
  circle: { name: 'Tròn', d: 'M2.0 50.0a48 48 0 1 1 96 0a48 48 0 1 1 -96 0z' },
  oval: { name: 'Bầu dục', d: 'M11 50a39 48 0 1 1 78 0a39 48 0 1 1 -78 0z' },
  heart: { name: 'Trái tim', d: 'M50 96C18 73 2 53 2 31 2 15 14 5 27 5c10 0 19 6 23 15C54 11 63 5 73 5c13 0 25 10 25 26 0 22-16 42-48 65z' },
  flower: { name: 'Bông hoa', d: 'M25.0 51.0a25 25 0 1 1 50 0a25 25 0 1 1 -50 0zM27.0 25.0a23 23 0 1 1 46 0a23 23 0 1 1 -46 0zM51.7 43.0a23 23 0 1 1 46 0a23 23 0 1 1 -46 0zM42.3 72.0a23 23 0 1 1 46 0a23 23 0 1 1 -46 0zM11.7 72.0a23 23 0 1 1 46 0a23 23 0 1 1 -46 0zM2.3 43.0a23 23 0 1 1 46 0a23 23 0 1 1 -46 0z' },
} as const
export type ShapeId = keyof typeof SHAPES
export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[]
export const stickerSrc = (kind: StickerKind) => `/img/s_${kind}.webp`

type Box = { left: number; top: number; width: number; height: number }
export type Figure = {
  alt: string
  body: string
  front: string | null
  /** Lớp tay phải tách đôi, đẩy ra hai bên để không che mã */
  split: boolean
  box: Box
  /** Khuôn để gắn mặt khách, vẽ bằng scripts/khuon-mat.py */
  face?: {
    /** Tóc, lông và bóng đè lên mép ảnh */
    shade: string
    /** Góc trái, góc trên, bề rộng của ô vuông chứa ảnh, tính theo khổ hình */
    at: number[]
    /** Nhân vật đã bỏ mặt cũ */
    body: string
    /** Mõm đã bỏ nên không vẽ lớp front */
    noFront?: boolean
  }
}
/** Lỗ mặt hình bầu dục, mọi nhân vật dùng chung nên căn một lần là vừa tất cả */
export const FACE_MASK = '/img/face_hole.webp'
/** Nửa bề rộng, nửa bề cao của lỗ mặt, tính theo cạnh ô vuông */
export const FACE_HOLE = { rx: 0.36, ry: 0.46 }
/** Chỗ đặt thẻ QR, thẻ luôn nằm giữa thiệp */
export type Slot = { top: number; angle: number; left?: number; scale?: number; noCaption?: boolean }
type Character = Figure & { name: string; slot: Slot }
export const EFFECTS = {
  none: 'Không',
  petals: 'Đào rơi',
  mai: 'Mai rơi',
  hearts: 'Thả tim',
  lixi: 'Mưa lì xì',
  fireworks: 'Pháo hoa',
  gold: 'Nhũ vàng',
  lanterns: 'Đèn trời',
  confetti: 'Tung hoa giấy',
} as const
export type EffectId = keyof typeof EFFECTS
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[]

const KID: Box = { left: 10, top: 104, width: 370, height: 404 }
export const CHARACTERS = {
  boy: { name: 'Bé trai', alt: 'Bé trai mặc áo dài đỏ cầm mã QR', body: '/img/boy.webp', front: '/img/hands.webp', split: true, box: KID, face: { shade: '/img/rim_boy.webp', at: [0.3298, 0.2585, 0.3382], body: '/img/boy_open.webp' }, slot: { top: 326, angle: -2 } },
  girl: { name: 'Bé gái', alt: 'Bé gái mặc áo dài vàng cầm mã QR', body: '/img/girl.webp', front: '/img/hands.webp', split: true, box: KID, face: { shade: '/img/rim_girl.webp', at: [0.3298, 0.2646, 0.3382], body: '/img/girl_open.webp' }, slot: { top: 326, angle: 2 } },
  wgoat: { name: 'Dê trắng', alt: 'Dê trắng ngậm mã QR', body: '/img/wgoat2.webp', front: '/img/wlip.webp', split: false, box: { left: -26, top: 26, width: 410, height: 709 }, face: { shade: '/img/rim_wgoat.webp', at: [0.4453, 0.1129, 0.3548], body: '/img/wgoat_open.webp', noFront: true }, slot: { top: 256, angle: -4 } },
  plush: { name: 'Dê bông', alt: 'Dê bông cầm mã QR', body: '/img/plush.webp', front: '/img/plushpaws.webp', split: true, box: KID, face: { shade: '/img/rim_plush.webp', at: [0.3371, 0.2590, 0.3237], body: '/img/plush_open.webp' }, slot: { top: 322, angle: 0 } },
  lion: { name: 'Lân', alt: 'Đầu lân ngậm mã QR', body: '/img/lion.webp', front: '/img/lionlip.webp', split: false, box: { left: 0, top: 60, width: 390, height: 426 }, face: { shade: '/img/rim_lion.webp', at: [0.3506, 0.3132, 0.2899], body: '/img/lion_open.webp' }, slot: { top: 332, angle: -2 } },
} satisfies Record<string, Character>
export type CharacterId = keyof typeof CHARACTERS
/** Thứ tự nhân vật trong màn gắn mặt */
export type FaceId = CharacterId
export const FACE_IDS: FaceId[] = ['wgoat', 'plush', 'boy', 'girl', 'lion']
export type FaceFrame = FaceId | ShapeId
export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[]

/** Nền là ảnh, hoặc vẽ bằng CSS trong backgrounds.css. light là nền sáng, chữ trên đó phải đậm */
type Background = { name: string; src?: string; cls?: string; light?: boolean }
export const BACKGROUNDS = {
  plush: { name: 'Đồi hoa đào', src: '/img/t_plush.webp' },
  day: { name: 'Vườn đào', src: '/img/t_day.webp', light: true },
  night: { name: 'Đêm pháo hoa', src: '/img/t_night.webp' },
  red: { name: 'Giấy đỏ', src: '/img/redpaper.webp' },
  lacquer: { name: 'Sơn mài', src: '/img/t_lacquer.webp' },
  paper: { name: 'Giấy dó', src: '/img/paper.webp', light: true },
  cloud: { name: 'Mây hồng', cls: 'bg-cloud', light: true },
  moon: { name: 'Đêm trăng', cls: 'bg-moon' },
  rays: { name: 'Tia nắng', cls: 'bg-rays' },
  gingham: { name: 'Caro hồng', cls: 'bg-gingham', light: true },
  mint: { name: 'Bạc hà', cls: 'bg-mint', light: true },
  peach: { name: 'Nắng sớm', cls: 'bg-peach', light: true },
  bokeh: { name: 'Lung linh', src: '/img/bokeh.webp' },
} satisfies Record<string, Background>
export type BackgroundId = keyof typeof BACKGROUNDS
export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[]

const WGOAT = CHARACTERS.wgoat
type Template = {
  name: string
  hasQr: boolean
  bg: Background
  /** Hình vẽ nằm sẵn trong nền nên không đổi nền được */
  bgLocked?: boolean
  figure: Figure | null
  slot: Slot | null
  effect: EffectId
}
const PLUSH = CHARACTERS.plush
export const TEMPLATES = {
  T0: { name: 'Tự thiết kế', hasQr: true, bg: BACKGROUNDS.paper, figure: null, slot: { top: 178, angle: 0 }, effect: 'none' },
  T8: { name: 'Mây hồng', hasQr: true, bg: BACKGROUNDS.cloud, figure: PLUSH, slot: PLUSH.slot, effect: 'hearts' },
  T1: { name: 'Dê ngậm lộc', hasQr: true, bg: { name: '', src: '/img/t_day.webp' }, figure: { ...WGOAT, box: { ...WGOAT.box, top: 32 } }, slot: { top: 262, angle: -3 }, effect: 'petals' },
  T14: { name: 'Ngọt như kẹo', hasQr: true, bg: BACKGROUNDS.gingham, figure: null, slot: { top: 192, angle: 0 }, effect: 'hearts' },
  T9: { name: 'Lân khai xuân', hasQr: true, bg: BACKGROUNDS.rays, figure: CHARACTERS.lion, slot: CHARACTERS.lion.slot, effect: 'confetti' },
  T13: { name: 'Nhắn xin lộc', hasQr: true, bg: BACKGROUNDS.peach, figure: null, slot: { top: 322, angle: 0, left: 44 }, effect: 'none' },
  T11: { name: 'Tờ lịch mùng Một', hasQr: true, bg: BACKGROUNDS.red, figure: null, slot: { top: 316, angle: 0 }, effect: 'petals' },
  T7: { name: 'Đêm trăng', hasQr: true, bg: BACKGROUNDS.moon, figure: CHARACTERS.girl, slot: CHARACTERS.girl.slot, effect: 'lanterns' },
  T6: { name: 'Dê bông', hasQr: true, bg: BACKGROUNDS.plush, figure: { ...PLUSH, box: { ...KID, top: 92 } }, slot: { top: 314, angle: 0 }, effect: 'petals' },
  T10: { name: 'Tem thư Tết', hasQr: true, bg: BACKGROUNDS.red, figure: CHARACTERS.boy, slot: CHARACTERS.boy.slot, effect: 'none' },
  T2: { name: 'Câu đối sơn mài', hasQr: true, bg: BACKGROUNDS.lacquer, figure: null, slot: { top: 254, angle: 0 }, effect: 'gold' },
  T12: { name: 'Phiếu nhận lộc', hasQr: true, bg: BACKGROUNDS.mint, figure: null, slot: { top: 312, angle: 0, left: 50 }, effect: 'none' },
  T4: { name: 'Nhũ vàng', hasQr: true, bg: { name: '', src: '/img/t_foil.webp' }, bgLocked: true, figure: null, slot: { top: 356, angle: 0, scale: 0.9, noCaption: true }, effect: 'gold' },
  T16: { name: 'Vòng hoa xuân', hasQr: false, bg: BACKGROUNDS.peach, figure: null, slot: null, effect: 'mai' },
  T5: { name: 'Đêm giao thừa', hasQr: false, bg: BACKGROUNDS.night, figure: { ...WGOAT, alt: 'Dê trắng ngậm bao lì xì', front: null, box: { left: 123, top: 187, width: 270, height: 467 } }, slot: null, effect: 'fireworks' },
  T15: { name: 'Cửa sổ xuân', hasQr: false, bg: { name: '', src: '/img/t_day.webp' }, figure: null, slot: null, effect: 'petals' },
  T17: { name: 'Mưa lì xì', hasQr: false, bg: BACKGROUNDS.rays, figure: null, slot: null, effect: 'lixi' },
  T3: { name: 'Tranh dân gian', hasQr: false, bg: { name: '', src: '/img/t_folk.webp' }, bgLocked: true, figure: null, slot: null, effect: 'none' },
} satisfies Record<string, Template>
export type TemplateId = keyof typeof TEMPLATES
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[]

export const FRAMES = {
  white: { name: 'Trắng', color: '#FFFFFF', swatch: '#D8C9B4' },
  gold: { name: 'Nhũ vàng', color: '#D9A648', swatch: '#D9A648' },
  red: { name: 'Đỏ Tết', color: '#A30F16', swatch: '#A30F16' },
} as const
export type FrameId = keyof typeof FRAMES
export const FRAME_IDS = Object.keys(FRAMES) as FrameId[]

/** x, y là tâm sticker; w là bề rộng; r là góc xoay (độ) */
export type Sticker = {
  id: number
  kind: StickerKind | 'text'
  x: number
  y: number
  w: number
  r: number
  /** Ba phần này chỉ dùng cho chữ khách tự viết */
  text?: string
  font?: TextFontId
  color?: TextColorId
  /** Hình cắt, chỉ dùng cho ảnh của khách */
  shape?: ShapeId
  /** Nằm sau lưng nhân vật */
  back?: boolean
}

export const TEXT_MAX = 60
/** Cỡ chữ tính theo w để dùng chung cách phóng to thu nhỏ với sticker */
export const textSize = (w: number) => w * 0.2
export const TEXT_FONTS = {
  phudu: { name: 'Đậm vui', css: "900 SIZE 'Phudu', sans-serif" },
  charm: { name: 'Thư pháp', css: "700 SIZE 'Charm', cursive" },
  lexend: { name: 'Tròn xinh', css: "600 SIZE 'Lexend', sans-serif" },
} as const
export type TextFontId = keyof typeof TEXT_FONTS
export const TEXT_FONT_IDS = Object.keys(TEXT_FONTS) as TextFontId[]
export const TEXT_COLORS = {
  red: { name: 'đỏ', fill: '#C4161F', edge: '#FFFFFF' },
  gold: { name: 'vàng', fill: '#FFD774', edge: '#7D0A11' },
  cream: { name: 'kem', fill: '#FFF6EC', edge: '#A30F16' },
  pink: { name: 'hồng', fill: '#E8577E', edge: '#FFFFFF' },
  green: { name: 'xanh', fill: '#1E7A4C', edge: '#FFFFFF' },
} as const
export type TextColorId = keyof typeof TEXT_COLORS
export const TEXT_COLOR_IDS = Object.keys(TEXT_COLORS) as TextColorId[]

export type Card = {
  template: TemplateId
  /** null là giữ hình của mẫu */
  character: CharacterId | null
  /** null là giữ nền của mẫu */
  background: BackgroundId | null
  stickers: Sticker[]
  /** Ảnh mặt khách đã cắt nhỏ. on là đang gắn vào nhân vật */
  face: { src: string; on: boolean } | null
  effect: EffectId
  frame: FrameId
  /** Cỡ thẻ QR theo phần trăm, 92 đến 108 */
  qrSize: number
  caption: string
  /** Thiệp chỉ có lời chúc thì không có mã, nhân vật cầm thẻ chữ Lộc */
  withQr: boolean
  /** Nội dung QR nhận tiền của khách */
  qr: string | null
  /** Mẫu tự thiết kế cho kéo thẻ QR đi chỗ khác, đây là tâm thẻ */
  qrAt: { x: number; y: number } | null
  wish: string
  sender: string
  /** Chữ có sẵn mà khách đã sửa, theo khoá trong TemplateArt. Không có là giữ chữ gốc */
  words: Record<string, string>
}

export const MAX_STICKERS = 30
export const MIN_STICKER_W = 26
export const MAX_STICKER_W = 460
/** Thẻ QR 140x165, giữ cho luôn nằm trọn trong thiệp */
export const QR_BOX = { w: 140, h: 165, minX: 80, maxX: 310, minY: 94, maxY: 426 }
export const CAPTION_MAX = 16
export const WISH_MAX = 160

/** Cách xếp sticker có sẵn cho từng nhân vật: loại, x, y, rộng, góc */
const LAYOUTS: Record<CharacterId, [StickerKind, number, number, number, number][]> = {
  boy: [
    ['t_cmnm', 195, 66, 196, -3],
    ['dao', 64, 140, 142, -18],
    ['mai', 330, 140, 132, 100],
    ['thetreo', 34, 290, 48, -4],
    ['lantern', 350, 268, 62, 5],
    ['banhchung', 52, 456, 80, -9],
    ['quat', 340, 458, 72, 8],
    ['hoadao', 112, 226, 32, 0],
    ['hoamai', 300, 214, 30, 20],
    ['hoadao', 292, 500, 28, 30],
  ],
  girl: [
    ['t_phat', 195, 70, 190, 3],
    ['mai', 62, 150, 142, -14],
    ['phao', 352, 170, 54, 6],
    ['keo', 58, 462, 96, -6],
    ['duahau', 340, 462, 84, 10],
    ['hoamai', 36, 300, 38, 0],
    ['hoadao', 354, 330, 36, 12],
    ['quat_giay', 44, 376, 84, -16],
  ],
  wgoat: [
    ['t_loc', 195, 60, 210, -3],
    ['dao', 338, 150, 140, 80],
    ['may', 50, 150, 100, 0],
    ['lantern', 36, 250, 56, -5],
    ['thetreo', 352, 330, 46, 5],
    ['banhchung', 48, 462, 82, -8],
    ['quat', 346, 466, 74, 9],
    ['hoadao', 52, 378, 36, 0],
  ],
  plush: [
    ['t_cmnm', 195, 62, 196, -3],
    ['dao', 52, 120, 110, -18],
    ['mai', 342, 120, 104, 100],
    ['thetreo', 34, 350, 46, -4],
    ['lantern', 354, 346, 56, 5],
    ['banhchung', 52, 456, 80, -9],
    ['quat', 340, 458, 72, 8],
    ['hoadao', 292, 500, 28, 30],
  ],
  lion: [
    ['t_an', 195, 34, 176, -3],
    ['phao', 30, 130, 46, -5],
    ['phao', 360, 130, 46, 5],
    ['lixi', 46, 440, 70, -12],
    ['lixi', 346, 440, 70, 12],
    ['hoamai', 40, 340, 34, 0],
    ['hoamai', 356, 340, 34, 20],
  ],
}
/** Món trang trí có sẵn của từng mẫu, khách kéo đi hay xoá đều được */
const TEMPLATE_STICKERS: Partial<Record<TemplateId, [StickerKind, number, number, number, number][]>> = {
  T8: [
    ['may', 62, 196, 96, -4],
    ['may', 338, 170, 84, 5],
    ['keo', 50, 452, 84, -10],
    ['duahau', 344, 456, 78, 10],
    ['hoadao', 40, 330, 40, 0],
    ['hoadao', 352, 320, 34, 20],
  ],
  T9: [
    ['phao', 32, 420, 52, -6],
    ['phao', 358, 420, 52, 6],
    ['lixi', 44, 62, 58, -14],
    ['lixi', 346, 62, 58, 14],
  ],
  T14: [
    ['duahau', 62, 140, 84, -12],
    ['keo', 330, 136, 96, 10],
    ['quat', 56, 300, 76, -6],
    ['debong', 336, 292, 92, 6],
    ['banhchung', 62, 446, 88, -8],
    ['may', 332, 456, 96, 0],
    ['hoadao', 196, 462, 48, 0],
  ],
  T13: [
    ['debong', 322, 420, 108, 4],
  ],
  T11: [
    ['dao', 42, 56, 120, -20],
    ['mai', 350, 60, 112, 100],
    ['quat', 354, 440, 66, 8],
    ['banhchung', 36, 444, 70, -8],
  ],
  T7: [
    ['lantern', 46, 170, 72, -6],
    ['lantern', 346, 150, 60, 6],
    ['may', 330, 262, 90, 0],
    ['may', 52, 300, 78, 0],
    ['banhchung', 50, 456, 78, -8],
    ['quat', 342, 460, 70, 8],
  ],
  T10: [
    ['hoadao', 76, 196, 34, 0],
    ['hoamai', 318, 240, 34, 10],
    ['banhchung', 72, 440, 66, -8],
    ['quat', 322, 440, 62, 8],
  ],
  T12: [
    ['hoamai', 344, 46, 46, 10],
  ],
  T16: [
    ['hoadao', 195, 94, 64, -30],
    ['hoadao', 249, 105, 46, -7],
    ['hoamai', 295, 136, 64, 16],
    ['hoamai', 326, 182, 46, -21],
    ['hoadao', 337, 236, 64, 2],
    ['hoadao', 326, 290, 46, 25],
    ['hoamai', 295, 336, 64, -12],
    ['hoamai', 249, 367, 46, 11],
    ['hoadao', 195, 378, 64, -26],
    ['hoadao', 141, 367, 46, -3],
    ['hoamai', 95, 336, 64, 20],
    ['hoamai', 64, 290, 46, -17],
    ['hoadao', 53, 236, 64, 6],
    ['hoadao', 64, 182, 46, 29],
    ['hoamai', 95, 136, 64, -8],
    ['hoamai', 141, 105, 46, 15],
    ['debong', 195, 440, 104, 0],
  ],
  T15: [
    ['lantern', 66, 96, 70, -4],
    ['lantern', 324, 96, 70, 4],
    ['dao', 84, 392, 120, -14],
    ['mai', 310, 392, 112, 100],
  ],
  T17: [
    ['quat_giay', 64, 430, 110, -14],
    ['phao', 346, 410, 58, 6],
    ['debong', 196, 374, 205, 0],
  ],
}
const baseStickers = (template: TemplateId, who: CharacterId | null): Sticker[] =>
  (who ? LAYOUTS[who] : TEMPLATE_STICKERS[template] ?? []).map(([kind, x, y, w, r], i) => ({ id: i + 1, kind, x, y, w, r }))

const CHARACTER_BG: Record<CharacterId, BackgroundId> = { boy: 'plush', girl: 'day', wgoat: 'red', plush: 'plush', lion: 'night' }

/** Khách chưa động vào sticker, nền thì đổi nhân vật sẽ đổi luôn cả bộ cho hợp */
export function withCharacter(card: Card, character: CharacterId | null): Card {
  const old = card.character
  const sameStickers = JSON.stringify(card.stickers) === JSON.stringify(baseStickers(card.template, old))
  const sameBg = card.background === (old && CHARACTER_BG[old])
  return {
    ...card,
    character,
    stickers: sameStickers ? baseStickers(card.template, character) : card.stickers,
    background: sameBg || !character ? character && CHARACTER_BG[character] : (card.background ?? CHARACTER_BG[character]),
  }
}

/** Mẫu và nhân vật gộp lại thành những thứ cần vẽ */
export function lookOf(card: Card) {
  const tpl: Template = TEMPLATES[card.template]
  const blank = card.template === 'T0' && !card.character
  const who: Character | null = card.character && CHARACTERS[card.character]
  const bg: Background = card.background && (who || !tpl.bgLocked) ? BACKGROUNDS[card.background] : tpl.bg
  return {
    figure: who || tpl.figure,
    slot: who ? who.slot : blank && !card.withQr ? null : tpl.slot,
    freeQr: blank && card.withQr,
    bg,
    bgLocked: !who && !!tpl.bgLocked,
    darkText: !!bg.light,
  }
}

export const WISH_QR = 'Năm Mùi lộc lá đầy chuồng, cho dê nhà mình xin chút lộc nhé!'
export const WISH_ONLY = 'Năm mới bình an, lộc lá đầy nhà, vui như dê gặp cỏ nhé!'
export const CAPTION_QR = 'Xin lộc nè!'
export const CAPTION_ONLY = 'Năm mới vui vẻ'

export function newCard(template: TemplateId, keep?: Card, withQr: boolean = TEMPLATES[template].hasQr): Card {
  const card: Card = {
    template,
    character: null,
    background: null,
    stickers: baseStickers(template, null),
    face: keep?.face ?? null,
    effect: TEMPLATES[template].effect,
    frame: 'gold',
    qrSize: 100,
    caption: CAPTION_QR,
    withQr: true,
    qr: keep?.qr ?? null,
    qrAt: null,
    wish: keep?.wish ?? WISH_QR,
    sender: keep?.sender ?? '',
    words: {},
  }
  return setWithQr(card, withQr)
}

/** Bật tắt mã QR, đổi câu có sẵn theo nếu khách chưa sửa */
export function setWithQr(card: Card, withQr: boolean): Card {
  const swap = (text: string, a: string, b: string) => (text === (withQr ? b : a) ? (withQr ? a : b) : text)
  return {
    ...card,
    withQr,
    caption: swap(card.caption, CAPTION_QR, CAPTION_ONLY),
    wish: swap(card.wish, WISH_QR, WISH_ONLY),
  }
}

/** Mẫu chỉ lời chúc nhưng khách lại thêm mã thì cần có nhân vật cầm mã */
export function addQr(card: Card, qr: string): Card {
  const next = { ...setWithQr(card, true), qr }
  return lookOf(next).slot ? next : withCharacter(next, 'boy')
}

export const hasPhotoSticker = (card: Card) => card.stickers.some((s) => s.kind === 'photo')
/** Ảnh có đang hiện ở đâu trên thiệp không. Không hiện thì không gửi kèm trong link */
export const faceShown = (card: Card) => !!card.face && ((card.face.on && !!lookOf(card).figure?.face) || hasPhotoSticker(card))

/** Pháo hoa và đèn trời ở xa nên bay sau lưng nhân vật */
export const isFar = (effect: EffectId) => effect === 'fireworks' || effect === 'lanterns'

/** Dê trắng đã gắn mặt, hoặc có ảnh dán che đầu, thì mõm không được lòi ra trên ảnh */
export function lipHidden(card: Card) {
  const { figure } = lookOf(card)
  if (!figure?.face?.noFront) return false
  const { left, top, width, height } = figure.box
  return !!card.face?.on || card.stickers.some((s) => s.kind === 'photo' && !s.back && Math.hypot(s.x - left - width * 0.544, s.y - top - height * 0.315) < s.w / 2 + 30)
}
