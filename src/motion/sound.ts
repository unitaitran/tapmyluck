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

/** Tiếng gảy dây kiểu đàn tranh: một nhúm nhiễu chạy vòng và nhỏ dần (Karplus-Strong) */
function pluck(c: BaseAudioContext, freq: number) {
  const rate = c.sampleRate
  const buf = c.createBuffer(1, Math.floor(rate * 1.7), rate)
  const out = buf.getChannelData(0)
  const n = Math.round(rate / freq - 0.5)
  // Nhiễu được làm mềm một lần cho đỡ gắt
  let prev = 0
  for (let i = 0; i < n; i++) out[i] = prev = (Math.random() * 2 - 1 + prev) / 2
  for (let i = n; i < out.length; i++) out[i] = 0.4985 * (out[i - n] + (i > n ? out[i - n - 1] : 0))
  const tail = Math.floor(rate * 0.3)
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail
  return buf
}

// Giai điệu tự viết trên năm nốt Đô Rê Fa Sol La, hai câu: [phách, nốt MIDI, to nhỏ]
const BEAT = 0.21
const BEATS = 64
const TUNE: [number, number, number][] = [
  [0, 67, 0.8], [1, 69, 0.7], [2, 72, 0.8], [3, 74, 0.9], [5, 77, 1], [6, 74, 0.7], [7, 72, 0.7],
  [8, 74, 0.9], [10, 69, 0.7], [11, 72, 0.7], [12, 74, 0.8], [13, 77, 0.8], [14, 79, 0.9],
  [16, 81, 1], [17, 79, 0.7], [18, 77, 0.7], [19, 79, 0.9], [21, 74, 0.7], [22, 77, 0.7], [23, 79, 0.8],
  [24, 72, 0.8], [25, 74, 0.8], [26, 77, 0.9], [28, 77, 1], [28.15, 81, 0.8], [28.3, 84, 0.8],
  [32, 81, 0.9], [33, 84, 0.8], [34, 81, 0.7], [35, 79, 0.8], [37, 77, 0.8], [38, 79, 0.7], [39, 81, 0.8],
  [40, 79, 0.9], [42, 74, 0.7], [43, 77, 0.7], [44, 79, 0.8], [45, 77, 0.7], [46, 74, 0.8],
  [48, 72, 0.9], [49, 74, 0.7], [50, 77, 0.8], [51, 74, 0.8], [53, 69, 0.7], [54, 72, 0.7], [55, 74, 0.8],
  [56, 77, 0.8], [57, 74, 0.7], [58, 72, 0.8], [60, 77, 1], [60.15, 81, 0.8], [60.3, 84, 0.8],
  ...[53, 60, 50, 57, 53, 55, 48, 53, 53, 57, 55, 50, 48, 53, 48, 53].map((n, i): [number, number, number] => [i * 4, n, i % 2 ? 0.65 : 0.8]),
]

function output(c: BaseAudioContext) {
  // Nén lại rồi đẩy to lên, loa điện thoại mới nghe rõ mà không bị rè
  const squeeze = c.createDynamicsCompressor()
  squeeze.threshold.value = -22
  squeeze.ratio.value = 4
  const master = c.createGain()
  master.gain.value = 1
  squeeze.connect(master).connect(c.destination)
  return squeeze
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
  paper.connect(band).connect(to)
  paper.start(at)
}

/** Một lượt nhạc, bắt đầu ở giây at. Trả về lúc hết lượt */
export function tune(c: BaseAudioContext, to: AudioNode, at: number, made: Map<number, AudioBuffer>) {
  for (const [beat, note, loud] of TUNE) {
    const freq = 440 * 2 ** ((note - 69) / 12)
    if (!made.has(note)) made.set(note, pluck(c, freq))
    const s = c.createBufferSource()
    s.buffer = made.get(note)!
    // Bù phần lẻ của chu kỳ để nốt cao không bị lệch giọng
    s.playbackRate.value = (freq * (Math.round(c.sampleRate / freq - 0.5) + 0.5)) / c.sampleRate
    const g = c.createGain()
    g.gain.value = loud * 0.75
    s.connect(g).connect(to)
    s.start(at + beat * BEAT)
  }
  return at + BEATS * BEAT
}

/** Phải gọi ngay trong lúc khách bấm, trình duyệt mới cho kêu */
function play(ripAfter: number | null, tuneAfter: number) {
  stopSound()
  try {
    const c = (ctx = new AudioContext())
    c.resume().catch(() => {})
    const to = output(c)
    const made = new Map<number, AudioBuffer>()
    const start = c.currentTime + 0.03
    if (ripAfter !== null) rip(c, to, start + ripAfter)
    let end = tune(c, to, start + tuneAfter, made)
    // Gần hết lượt thì xếp lượt sau. Lúc tạm im đồng hồ của ctx cũng dừng nên phải hỏi lại đều
    const next = () => {
      if (ctx !== c) return
      if (end - c.currentTime < 3) end = tune(c, to, end, made)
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

/** Tiếng gõ mõ: "cốc" cao, "lộc" trầm */
export function knock(c: BaseAudioContext, to: AudioNode, at: number, up: boolean) {
  const base = up ? 980 : 735
  // Thân gỗ kêu nhiều tiếng một lúc, tiếng càng cao tắt càng nhanh
  for (const [times, loud, len] of [[1, 0.5, 0.11], [2.42, 0.2, 0.05], [4.1, 0.1, 0.025]]) {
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
export function playTap(up: boolean) {
  if (!soundOn()) return
  try {
    const c = (tapCtx ??= new AudioContext())
    if (c.state !== 'running') c.resume().catch(() => {})
    knock(c, c.destination, c.currentTime + 0.005, up)
  } catch {
    // Không có tiếng thì nút vẫn chạy như thường
  }
}
