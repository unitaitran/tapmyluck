import { gcm } from '@noble/ciphers/aes.js'
import { randomBytes } from '@noble/ciphers/utils.js'
import { faceShown, type Card } from '../card/data'
import { CODE, pick, unlock } from '../../shared/code'
import { cleanName } from '../../shared/name'
import { parseCard } from './parseCard'
import { store } from './store'

// Dùng thư viện thay cho crypto.subtle vì có trình duyệt trong app không hỗ trợ
const toText = (b: Uint8Array) => {
  let s = ''
  for (const n of b) s += String.fromCharCode(n)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const toBytes = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export function encrypt(card: Card, key: Uint8Array) {
  const nonce = randomBytes(12)
  const body = gcm(key, nonce).encrypt(new TextEncoder().encode(JSON.stringify(card)))
  const all = new Uint8Array(12 + body.length)
  all.set(nonce)
  all.set(body, 12)
  return toText(all)
}

export function decrypt(data: string, key: Uint8Array): Card | null {
  try {
    const all = toBytes(data)
    const plain = gcm(key, all.slice(0, 12)).decrypt(all.slice(12))
    return parseCard(JSON.parse(new TextDecoder().decode(plain)))
  } catch {
    return null
  }
}

// Bấm tới lui mà thiệp không đổi thì dùng lại link cũ
const STORE = 'openmyluck-link-3'
let last: { card: string; path: string; id: string } | null = null
const finalCard = (card: Card): Card => ({ ...card, face: faceShown(card) ? card.face : null, qr: card.withQr ? card.qr : null, stickers: card.stickers.filter((s) => s.kind !== 'text' || s.text?.trim()), wish: card.wish.trim(), sender: cleanName(card.sender) })

// Mã xoá của các thiệp đã gửi từ máy này
const SENT = 'openmyluck-sent'
type Sent = { id: string; del: string }
const sent = (): Sent[] => {
  const list = store.get<Sent[]>(SENT)
  return Array.isArray(list) ? list : []
}
const forget = (id: string) => {
  store.set(SENT, sent().filter((s) => s.id !== id))
  if (last?.id === id) {
    last = null
    try {
      sessionStorage.removeItem(STORE)
    } catch {
      // Trình duyệt chặn bộ nhớ
    }
  }
}

export const isMine = (id: string) => sent().some((s) => s.id === id)

/** Xoá trên server. Thiệp vốn đã mất cũng coi như xong */
export async function deleteCard(id: string): Promise<boolean> {
  const mine = sent().find((s) => s.id === id)
  if (!mine) return false
  try {
    const res = await fetch(`/api/cards/${id}`, { method: 'DELETE', headers: { 'X-Delete-Code': mine.del } })
    if (!res.ok && res.status !== 404) return false
    forget(id)
    return true
  } catch {
    return false
  }
}

export type Reason = 'anh' | 'lua' | 'xau'

/** Gửi kèm khoá để người làm web mở được thiệp ra xem */
export const reportCard = (id: string, key: string, reason: Reason): Promise<boolean> =>
  fetch('/api/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, key, reason }) }).then((r) => r.ok, () => false)

export type SentLink = { url: string; id: string }

export function savedLink(card: Card): SentLink | null {
  if (!last) {
    try {
      last = JSON.parse(sessionStorage.getItem(STORE) ?? 'null')
    } catch {
      return null
    }
  }
  return last?.card === JSON.stringify(finalCard(card)) ? { url: location.origin + last.path, id: last.id } : null
}

export async function createLink(card: Card): Promise<void> {
  if (savedLink(card)) return
  const final = finalCard(card)
  const code = pick(8, randomBytes)
  const { id, key } = unlock(code)
  const del = toText(randomBytes(16))
  const res = await fetch('/api/cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, name: final.sender, data: encrypt(final, key), look: final.template, del }),
  })
  if (!res.ok) throw new Error(`save ${res.status}`)
  store.set(SENT, [{ id, del }, ...sent()].slice(0, 50))
  last = { card: JSON.stringify(final), path: `/${code}`, id }
  try {
    sessionStorage.setItem(STORE, JSON.stringify(last))
  } catch {
    // Trình duyệt chặn bộ nhớ thì vẫn còn trong biến
  }
}

/** Địa chỉ của một lì xì. key là phần gửi kèm khi báo xấu: mã trong link, hoặc khoá của link kiểu cũ */
export type Address = { id: string; key: string; secret: Uint8Array | null }

export function readAddress(path: string, hash: string): Address | null {
  const code = path.slice(1).replace(/\/$/, '')
  if (CODE.test(code)) {
    const { id, key } = unlock(code)
    return { id, key: code, secret: key }
  }
  // Link kiểu cũ: /t/<id>#<khoá>
  const old = path.match(/^\/t\/([^/]+)\/?$/)
  if (!old) return null
  const key = hash.slice(1)
  let secret: Uint8Array | null = null
  try {
    if (key) secret = toBytes(key)
  } catch {
    // Khoá bị sứt
  }
  return { id: old[1], key, secret }
}

export type OpenResult = { ok: true; card: Card } | { ok: false; reason: 'gone' | 'bad-link' | 'network' }

export async function openLink({ id, secret }: Address): Promise<OpenResult> {
  if (!secret) return { ok: false, reason: 'bad-link' }
  try {
    const res = await fetch(`/api/cards/${encodeURIComponent(id)}`)
    if (res.status === 404) return { ok: false, reason: 'gone' }
    if (!res.ok) return { ok: false, reason: 'network' }
    const { data } = (await res.json()) as { data: string }
    const card = decrypt(data, secret)
    return card ? { ok: true, card } : { ok: false, reason: 'bad-link' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}
