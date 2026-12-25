import { BACKGROUNDS, type EffectId, type StickerKind, type TemplateId } from './data'

/** Hình in trên phong bao. Không có skin thì dùng bao đỏ in dê nhũ vàng */
export type Skin = {
  base: string
  /** Màu nắp và cạnh bên */
  dark: string
  ink: string
  word: string
  small?: string
  art?: StickerKind
  kind?: 'ring' | 'diamond' | 'calendar' | 'ticket' | 'mail' | 'candy'
}
type Prop = [StickerKind, number, number, number, number]
export type Who = 'wgoat' | 'boy' | 'girl' | 'plush' | 'lion'
export type Scene = {
  bg: { src?: string; cls?: string }
  /** Nền sáng thì chữ đỏ, nền tối thì chữ kem */
  light?: boolean
  who: Who | null
  skin?: Skin
  /** Đồ trang trí quanh bao, toạ độ theo khung 390x744 */
  props: Prop[]
  /** Những món nằm đè trước bao */
  front?: Prop[]
  extra?: 'chat' | 'window' | 'banners' | 'sun'
  effect: EffectId
}

/** Cảnh người nhận thấy khi mở link, mỗi mẫu một cảnh. Đổi ở đây thì vẽ lại ảnh link bằng `npm run anh-link` */
export const SCENES: Record<TemplateId, Scene> = {
  T0: {
    bg: BACKGROUNDS.paper, light: true, who: null, effect: 'mai',
    skin: { base: 'repeating-linear-gradient(135deg,#d92b32 0 16px,#e8474b 16px 32px)', dark: '#a30f16', ink: '#fff6ec', word: 'Lộc', small: 'làm riêng cho bạn', art: 'quat', kind: 'ring' },
    props: [['dao', 52, 236, 170, -20], ['mai', 346, 232, 150, 100], ['lantern', 344, 420, 84, 8], ['thetreo', 42, 430, 66, -6]],
    front: [['banhchung', 70, 590, 116, -10], ['debong', 326, 580, 150, 8]],
  },
  T8: {
    bg: BACKGROUNDS.cloud, light: true, who: 'plush', effect: 'hearts',
    skin: { base: 'radial-gradient(circle,rgb(255 255 255 / 55%) 0 3px,transparent 4px) 0 0/22px 22px,linear-gradient(#ff9db5,#f2708f)', dark: '#d9486c', ink: '#fff', word: 'Lộc yêu', small: 'mềm như mây', art: 'hoadao', kind: 'ring' },
    props: [['may', 44, 214, 130, -4], ['may', 350, 188, 116, 5], ['hoadao', 34, 520, 56, 10], ['hoadao', 362, 540, 46, 30]],
  },
  T1: { bg: { src: '/img/day2.webp' }, light: true, who: 'wgoat', props: [], effect: 'petals' },
  T14: {
    bg: BACKGROUNDS.gingham, light: true, who: null, effect: 'hearts',
    skin: { base: 'repeating-linear-gradient(90deg,#fff 0 18px,#ffd0da 18px 36px)', dark: '#e0456b', ink: '#d3264f', word: 'Ngọt lắm', small: 'bóc kẹo nha', art: 'keo', kind: 'candy' },
    props: [['keo', 58, 250, 126, -18], ['duahau', 340, 256, 112, 14], ['quat', 42, 440, 88, -8], ['may', 352, 430, 110, 0]],
    front: [['keo', 326, 588, 130, 12], ['debong', 66, 578, 150, -7]],
  },
  T9: {
    bg: BACKGROUNDS.rays, who: 'lion', effect: 'confetti',
    skin: { base: 'radial-gradient(circle at 50% 45%,#ffe9a6,#f0b93f)', dark: '#c98a1b', ink: '#b3131b', word: 'Khai xuân', small: 'Đinh Mùi 2027', art: 'phao', kind: 'ring' },
    props: [['phao', 28, 470, 70, -6], ['phao', 362, 470, 70, 6]],
  },
  T13: {
    bg: BACKGROUNDS.peach, light: true, who: null, extra: 'chat', effect: 'none',
    skin: { base: 'linear-gradient(160deg,#ff7a6b,#d92b48)', dark: '#a8172f', ink: '#fff6ec', word: '1 lộc mới', small: 'chạm để xem', art: 'debong', kind: 'ring' },
    props: [],
    front: [['hoadao', 72, 600, 60, -10], ['hoamai', 326, 590, 52, 12]],
  },
  T11: {
    bg: BACKGROUNDS.red, who: null, effect: 'petals',
    skin: { base: 'linear-gradient(#fffaf0,#f8ecd6)', dark: '#8e0f16', ink: '#c4161f', word: '1', small: 'Mùng Một Tết', kind: 'calendar' },
    props: [['dao', 56, 240, 190, -20], ['mai', 344, 236, 170, 100]],
    front: [['banhchung', 64, 584, 120, -9], ['quat', 330, 584, 104, 9]],
  },
  T7: {
    bg: BACKGROUNDS.moon, who: 'girl', effect: 'lanterns',
    skin: { base: 'radial-gradient(circle at 22% 24%,#ffe9b8 0 1.5px,transparent 2.5px) 0 0/46px 52px,linear-gradient(#3a1d5c,#7a2b63)', dark: '#2a1245', ink: '#ffdf8e', word: 'Lộc đầy', small: 'như trăng rằm', art: 'lantern', kind: 'ring' },
    props: [['lantern', 42, 250, 82, -6], ['lantern', 350, 226, 70, 6], ['may', 34, 440, 110, 0], ['may', 360, 420, 100, 0]],
  },
  T6: {
    bg: BACKGROUNDS.plush, who: 'plush', effect: 'petals',
    skin: { base: 'radial-gradient(circle,rgb(255 223 142 / 40%) 0 2px,transparent 3px) 0 0/20px 20px,linear-gradient(#15795f,#0c5a47)', dark: '#084234', ink: '#ffdf8e', word: 'Bông lộc', small: 'Đinh Mùi 2027', art: 'debong', kind: 'ring' },
    props: [['dao', 40, 250, 130, -20], ['mai', 356, 250, 116, 100]],
  },
  T10: {
    bg: { cls: 'bg-stamp' }, light: true, who: 'boy', effect: 'none',
    skin: { base: '#fffaf0', dark: '#e3d3b4', ink: '#a30f16', word: 'Gửi bạn', small: 'thư hoả tốc từ mùa xuân', art: 'hoamai', kind: 'mail' },
    props: [['hoadao', 36, 300, 50, 0], ['hoamai', 356, 270, 48, 12], ['may', 44, 200, 100, 0]],
  },
  T2: {
    bg: BACKGROUNDS.lacquer, who: null, extra: 'banners', effect: 'gold',
    skin: { base: 'linear-gradient(#b3131b,#7d0a11)', dark: '#5e060c', ink: '#ffdf8e', word: 'Lộc', small: 'Tân niên hạnh phúc', kind: 'diamond' },
    props: [], front: [['hoamai', 108, 566, 58, -10], ['hoamai', 284, 570, 48, 14]],
  },
  T12: {
    bg: BACKGROUNDS.mint, light: true, who: 'plush', effect: 'confetti',
    skin: { base: '#fbf1df', dark: '#c9b48c', ink: '#a30f16', word: 'Vé nhận lộc', small: 'Số 2027', kind: 'ticket' },
    props: [['hoamai', 40, 250, 60, 0], ['hoamai', 352, 300, 46, 20]],
  },
  T4: {
    bg: { cls: 'bg-foil' }, who: null, effect: 'gold',
    props: [['mai', 60, 240, 170, -16], ['mai', 340, 250, 160, 96]],
    front: [['lantern', 40, 560, 90, -5], ['lantern', 350, 560, 90, 5]],
  },
  T16: {
    bg: BACKGROUNDS.peach, light: true, who: null, effect: 'mai',
    skin: { base: 'linear-gradient(#fff6ec,#ffe3d6)', dark: '#f0a48f', ink: '#c4161f', word: 'Xuân', small: 'nở trong tay bạn', art: 'hoadao', kind: 'ring' },
    props: [['hoadao', 84, 236, 92, 0], ['hoamai', 48, 318, 80, 20], ['hoadao', 38, 408, 86, 40], ['hoamai', 50, 498, 78, 0], ['hoamai', 150, 200, 74, 30], ['hoadao', 240, 200, 82, 10], ['hoamai', 308, 238, 84, 0], ['hoadao', 344, 322, 90, 25], ['hoamai', 352, 414, 78, 10], ['hoadao', 340, 502, 86, 50]],
    front: [['hoadao', 88, 580, 84, 12], ['hoamai', 304, 582, 84, 24], ['hoadao', 196, 612, 66, 0]],
  },
  T5: { bg: { src: '/img/t_night.webp' }, who: 'wgoat', props: [], effect: 'fireworks' },
  T15: {
    bg: { cls: 'bg-wall' }, light: true, who: null, extra: 'window', effect: 'petals',
    skin: { base: 'linear-gradient(#e25b72,#b92a48)', dark: '#8c1a34', ink: '#fff1dc', word: 'An lành', small: 'xuân qua cửa sổ', art: 'dao', kind: 'ring' },
    props: [], front: [['dao', 58, 590, 140, -14], ['quat', 334, 590, 100, 8]],
  },
  T17: {
    bg: BACKGROUNDS.rays, who: 'boy', effect: 'lixi',
    props: [['lixi', 40, 250, 74, -18], ['lixi', 350, 262, 66, 16], ['quat_giay', 34, 420, 110, -14]],
  },
  T3: {
    bg: BACKGROUNDS.paper, light: true, who: null, extra: 'sun', effect: 'none',
    skin: { base: 'url(/img/paper.webp) center/cover', dark: '#b8281f', ink: '#2c1c18', word: 'Lộc', small: 'Xuân Đinh Mùi', art: 'detrang', kind: 'diamond' },
    props: [['dao', 60, 250, 180, -20]], front: [['quat_giay', 320, 590, 130, 8]],
  },
}

/** Ảnh story khổ 390x693: khung cảnh 390x744 phóng bao nhiêu, dời xuống bao nhiêu để đầu nhân vật nằm dưới dòng chữ */
export const STORY = {
  stage: (who: Who | null, extra?: Scene['extra']) => {
    if (who === 'plush') return { zoom: 0.83, top: 98 }
    if (who === 'lion') return { zoom: 0.81, top: 94 }
    if (who === 'wgoat') return { zoom: 0.93, top: 108 }
    if (who) return { zoom: 0.89, top: 62 }
    return extra === 'chat' ? { zoom: 0.88, top: 96 } : { zoom: 1.06, top: -14 }
  },
}
