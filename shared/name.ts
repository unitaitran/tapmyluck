export const NAME_MAX = 20

/** Tên hiện ở ảnh xem trước nên chỉ giữ chữ, số, dấu cách, - ' và emoji, để không ai nhét link vào */
export const cleanName = (raw: string) =>
  [...raw.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f '-]/gu, '').replace(/\s+/g, ' ').trim()]
    .slice(0, NAME_MAX)
    .join('')
    .trim()

export const bagTitle = (name: string) => (name ? `Dê nhà ${name} có lộc cho bạn` : 'Dê có lộc cho bạn')
