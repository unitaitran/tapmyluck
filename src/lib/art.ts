declare const __ART__: string

/** Địa chỉ ảnh vẽ sẵn của mẫu, kèm dấu phiên bản tính trong vite.config.ts */
export const artOf = (kind: 'story' | 'gif' | 'og', template: string) => `/${kind}/${template}.${kind === 'gif' ? 'gif' : 'jpg'}?v=${__ART__}`
