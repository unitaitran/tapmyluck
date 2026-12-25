import { store } from '../lib/store'

const KEY = 'openmyluck-sound'
export const soundOn = () => store.get<string>(KEY) !== 'off'

let ctx: AudioContext | null = null
let again = 0

export function stopSound() {
  clearTimeout(again)
  ctx?.close().catch(() => {})
  ctx = null
}

/** Chuyển app thì tạm im, quay lại thì chơi tiếp */
export function hushWhenHidden() {
  if (document.hidden) ctx?.suspend().catch(() => {})
  else ctx?.resume().catch(() => {})
}

/** Bật lại là kêu ngay, để khách biết loa đang mở */
export function setSound(on: boolean) {
  store.set(KEY, on ? 'on' : 'off')
  if (on) play(null, 0)
  else stopSound()
}

// Bản nhạc tự viết, chậm và êm kiểu hộp nhạc, tám nhịp. [phách, nốt MIDI, to nhỏ]
const BEAT = 0.76
const BEATS = 32
const CHORDS = [[53, 60, 65, 69], [50, 57, 62, 65], [46, 53, 62, 65], [48, 55, 60, 64], [53, 60, 65, 69], [57, 60, 64, 60], [46, 53, 62, 65], [48, 55, 60, 64]]
const TUNE: [number, number, number][] = [
  [0, 72, 0.9], [2, 77, 0.9], [3.5, 76, 0.6], [4, 74, 0.9],
  [8, 74, 0.7], [9, 77, 0.8], [10, 81, 0.9], [12, 79, 0.85],
  [16, 81, 0.9], [17.5, 79, 0.6], [18, 77, 0.8], [20, 76, 0.85], [22, 72, 0.7],
  [24, 74, 0.8], [25, 77, 0.8], [26, 79, 0.9], [27, 77, 0.65], [28, 76, 0.8], [30, 79, 0.55],
  // Rải hợp âm rất nhỏ ở dưới
  ...CHORDS.flatMap((chord, bar) => chord.map((n, i): [number, number, number] => [bar * 4 + i, n, i ? 0.3 : 0.42])),
]

/** Lọc bớt tiếng chói rồi thêm chút vang cho mềm */
export function output(c: BaseAudioContext) {
  const soft = c.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 2600
  const master = c.createGain()
  master.gain.value = 0.4
  const echo = c.createDelay(1)
  echo.delayTime.value = BEAT / 2
  const again = c.createGain()
  again.gain.value = 0.26
  soft.connect(master)
  soft.connect(echo)
  echo.connect(again).connect(echo)
  again.connect(master)
  master.connect(c.destination)
  return soft
}

/** Tiếng xé giấy, bắt đầu ở giây at */
export function rip(c: BaseAudioContext, to: AudioNode, at: number) {
  const len = 0.42
  const noise = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate)
  const data = noise.getChannelData(0)
  let grain = 1
  for (let i = 0; i < data.length; i++) {
    // Thớ giấy đứt từng nhịp nhỏ
    if (i % 260 === 0) grain = Math.random() < 0.3 ? 1 : 0.25 + Math.random() * 0.35
    const p = i / data.length
    data[i] = (Math.random() * 2 - 1) * grain * Math.min(1, p * 14) * (1 - p) ** 0.7
  }
  const paper = c.createBufferSource()
  paper.buffer = noise
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.8
  band.frequency.setValueAtTime(1800, at)
  band.frequency.linearRampToValueAtTime(5200, at + len)
  const quiet = c.createGain()
  quiet.gain.value = 0.7
  paper.connect(band).connect(quiet).connect(to)
  paper.start(at)
}

/** Một nốt hộp nhạc: vào êm, ngân rồi tắt dần */
function chime(c: BaseAudioContext, to: AudioNode, at: number, note: number, loud: number) {
  const freq = 440 * 2 ** ((note - 69) / 12)
  for (const [times, part, len] of [[1, 1, 2.6], [2, 0.16, 1.1], [3, 0.05, 0.5]]) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.value = freq * times
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(loud * part * 0.6, at + 0.018)
    g.gain.setTargetAtTime(0, at + 0.018, len / 5)
    o.connect(g).connect(to)
    o.start(at)
    o.stop(at + len)
  }
}

/** Một lượt nhạc, bắt đầu ở giây at. Trả về lúc hết lượt */
export function tune(c: BaseAudioContext, to: AudioNode, at: number) {
  for (const [beat, note, loud] of TUNE) chime(c, to, at + beat * BEAT, note, loud)
  return at + BEATS * BEAT
}

/** Phải gọi ngay trong lúc khách bấm, trình duyệt mới cho kêu */
function play(ripAfter: number | null, tuneAfter: number) {
  stopSound()
  try {
    const c = (ctx = new AudioContext())
    c.resume().catch(() => {})
    const to = output(c)
    const start = c.currentTime + 0.03
    if (ripAfter !== null) rip(c, to, start + ripAfter)
    let end = tune(c, to, start + tuneAfter)
    // Gần hết lượt thì xếp lượt sau. Lúc tạm im đồng hồ của ctx cũng dừng nên phải hỏi lại đều
    const next = () => {
      if (ctx !== c) return
      if (end - c.currentTime < 3) end = tune(c, to, end)
      again = window.setTimeout(next, 1000)
    }
    next()
  } catch {
    // Không có tiếng thì bao vẫn bóc như thường
  }
}

export function playOpening(calm: boolean) {
  if (soundOn()) play(calm ? 0 : 0.9, calm ? 0.4 : 1.75)
}

let tapCtx: AudioContext | null = null

/** Tiếng gõ mõ nhỏ, đi cùng chữ "lộc!" */
export function knock(c: BaseAudioContext, to: AudioNode, at: number) {
  const base = 735
  // Thân gỗ kêu nhiều tiếng một lúc, tiếng càng cao tắt càng nhanh
  for (const [times, loud, len] of [[1, 0.24, 0.11], [2.42, 0.07, 0.05]]) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.setValueAtTime(base * times * 1.12, at)
    o.frequency.exponentialRampToValueAtTime(base * times, at + 0.02)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(loud, at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g).connect(to)
    o.start(at)
    o.stop(at + len + 0.01)
  }
}

/** Phải gọi ngay trong lúc khách bấm */
export function playTap() {
  if (!soundOn()) return
  try {
    const c = (tapCtx ??= new AudioContext())
    if (c.state !== 'running') c.resume().catch(() => {})
    knock(c, c.destination, c.currentTime + 0.005)
  } catch {
    // Không có tiếng thì nút vẫn chạy như thường
  }
}
