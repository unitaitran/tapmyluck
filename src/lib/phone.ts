/** Trình duyệt nằm trong app khác, hay chặn tải tệp và bảng chia sẻ */
export const IN_APP = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Zalo|TikTok|musical_ly|Bytedance|Line\//i
/** iPhone lưu ảnh qua bảng chia sẻ, máy khác thì tải thẳng về */
export const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Trình duyệt trong app hay chặn cách trên
    const box = document.createElement('textarea')
    box.value = text
    box.readOnly = true
    box.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
    document.body.append(box)
    box.select()
    box.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    box.remove()
    return ok
  }
}
