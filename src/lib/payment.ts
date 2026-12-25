function crc16(text: string) {
  let crc = 0xffff
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc
}

/** Đúng chuẩn mã nhận tiền ở Việt Nam (VietQR và các ví dùng chung chuẩn), không phải link hay chữ thường */
export function isPaymentQr(text: string): boolean {
  if (!text.startsWith('000201') || text.length > 600 || !/^[\x20-\x7e]+$/.test(text)) return false
  const fields = new Map<string, string>()
  let i = 0
  while (i < text.length) {
    const head = text.slice(i, i + 4)
    if (!/^\d{4}$/.test(head)) return false
    const end = i + 4 + Number(head.slice(2))
    if (end > text.length) return false
    fields.set(head.slice(0, 2), text.slice(i + 4, end))
    i = end
  }
  const crc = fields.get('63')
  return fields.get('58') === 'VN' && !!crc && text.endsWith(`6304${crc}`) && parseInt(crc, 16) === crc16(text.slice(0, -4))
}
