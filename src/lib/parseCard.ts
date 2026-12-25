import {
  BACKGROUNDS, CAPTION_MAX, CARD_H, CARD_W, CHARACTERS, EFFECTS, FRAMES, MAX_STICKERS, MAX_STICKER_W, MIN_STICKER_W,
  QR_BOX, SHAPES, STICKERS, TEMPLATES, TEXT_COLORS, TEXT_FONTS, TEXT_MAX, WISH_MAX, type Card, type Sticker,
} from '../card/data'
import { WORD_MAX } from '../card/Words'
import { cleanName } from '../../shared/name'
import { MAX_FACE } from './facePhoto'
import { isPaymentQr } from './payment'

const num = (v: unknown, lo: number, hi: number, or: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or
const key = <T extends object>(set: T, v: unknown): keyof T | null =>
  typeof v === 'string' && Object.hasOwn(set, v) ? (v as keyof T) : null

/** Thiệp từ link hay bộ nhớ đều coi là không đáng tin: chỉ lấy đúng những gì mình biết vẽ */
export function parseCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Record<string, unknown>
  const template = key(TEMPLATES, c.template)
  if (!template) return null
  const f = c.face as { src?: unknown; on?: unknown } | null | undefined
  const face = typeof f?.src === 'string' && f.src.length <= MAX_FACE && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(f.src) ? { src: f.src, on: f.on === true } : null
  const stickers = (Array.isArray(c.stickers) ? c.stickers : []).slice(0, MAX_STICKERS).flatMap((s, i): Sticker[] => {
    const kind = s?.kind === 'text' ? 'text' : key(STICKERS, s?.kind)
    if (!kind || (kind === 'photo' && !face)) return []
    const words = kind === 'text' ? { text: String(s.text ?? '').slice(0, TEXT_MAX), font: key(TEXT_FONTS, s.font) ?? 'phudu', color: key(TEXT_COLORS, s.color) ?? 'red' } : {}
    return [{ ...words, ...(kind === 'photo' && { shape: key(SHAPES, s.shape) ?? 'circle' }), ...(s.back === true && { back: true }), id: i + 1, kind, x: num(s.x, 0, CARD_W, 195), y: num(s.y, 0, CARD_H, 100), w: num(s.w, MIN_STICKER_W, MAX_STICKER_W, 88), r: num(s.r, -360, 360, 0) }]
  })
  const at = c.qrAt as { x?: unknown; y?: unknown } | null | undefined
  return {
    template,
    character: key(CHARACTERS, c.character),
    background: key(BACKGROUNDS, c.background),
    stickers,
    face,
    effect: key(EFFECTS, c.effect) ?? 'none',
    frame: key(FRAMES, c.frame) ?? 'white',
    qrSize: num(c.qrSize, 92, 108, 100),
    caption: String(c.caption ?? '').slice(0, CAPTION_MAX),
    withQr: c.withQr === true,
    qr: typeof c.qr === 'string' && isPaymentQr(c.qr) ? c.qr : null,
    qrAt: at && typeof at === 'object' ? { x: num(at.x, QR_BOX.minX, QR_BOX.maxX, 195), y: num(at.y, QR_BOX.minY, QR_BOX.maxY, 260) } : null,
    wish: String(c.wish ?? '').slice(0, WISH_MAX),
    sender: cleanName(String(c.sender ?? '')),
    words: Object.fromEntries(Object.entries(c.words && typeof c.words === 'object' ? c.words : {}).filter(([k, v]) => /^[a-z][a-z0-9]{0,4}$/.test(k) && typeof v === 'string').slice(0, 14).map(([k, v]) => [k, (v as string).slice(0, WORD_MAX)])),
  }
}
