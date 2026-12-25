import qrcode from 'qrcode-generator'

/** Vẽ mã thành một nét SVG, dùng chung cho thiệp và ảnh story */
export function qrPath(text: string) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  let d = ''
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!qr.isDark(y, x)) continue
      const from = x
      while (x + 1 < size && qr.isDark(y, x + 1)) x++
      d += `M${from} ${y}h${x - from + 1}v1H${from}z`
    }
  }
  return { size, d }
}
