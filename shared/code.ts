import { pbkdf2 } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { utf8ToBytes } from '@noble/hashes/utils.js'

// Bỏ các ký tự dễ nhìn nhầm: I l O o 0 1
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'

export function pick(length: number, bytes: (n: number) => Uint8Array) {
  let out = ''
  while (out.length < length) {
    const n = bytes(1)[0]
    // Bỏ phần dư để các ký tự có xác suất bằng nhau
    if (n < 256 - (256 % ABC.length)) out += ABC[n % ABC.length]
  }
  return out
}

/** Mã 8 ký tự trong link, ví dụ tapmyluck.duckdns.org/aB3dE5fG */
export const CODE = /^[A-HJ-NP-Za-km-np-z2-9]{8}$/

/**
 * Từ mã trong link tính ra chỗ cất thiệp và chìa mở thiệp.
 * Kho chỉ giữ id và thiệp đã khoá, từ id không tính ngược ra mã được, nên có kho cũng không đọc được thiệp.
 */
export function unlock(code: string) {
  const out = pbkdf2(sha256, utf8ToBytes(code), utf8ToBytes('tapmyluck-link-1'), { c: 2000, dkLen: 26 })
  return { id: Array.from(out.subarray(0, 10), (n) => ABC[n % ABC.length]).join(''), key: out.slice(10) }
}
