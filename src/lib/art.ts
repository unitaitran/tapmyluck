declare const __ART__: string

/** Địa chỉ ảnh vẽ sẵn của mẫu, kèm dấu phiên bản tính trong vite.config.ts */
export const artOf = (kind: 'og' | 'lop', name: string) => `/${kind}/${name}.${kind === 'og' ? 'jpg' : 'webp'}?v=${__ART__}`
