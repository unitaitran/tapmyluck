import { store } from '../lib/store'

const KEY = 'openmyluck-sound'
export const soundOn = () => store.get<string>(KEY) !== 'off'

let ctx: AudioContext | null = null

export function stopSound() {
  ctx?.close().catch(() => {})
  ctx = null
}

export function setSound(on: boolean) {
  store.set(KEY, on ? 'on' : 'off')
  if (!on) stopSound()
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

// Giai điệu tự viết trên năm nốt Đô Rê Fa Sol La: [phách, nốt MIDI, to nhỏ]
const BEAT = 0.21
const TUNE: [number, number, number][] = [
  [0, 67, 0.8], [1, 69, 0.7], [2, 72, 0.8], [3, 74, 0.9], [5, 77, 1], [6, 74, 0.7], [7, 72, 0.7],
  [8, 74, 0.9], [10, 69, 0.7], [11, 72, 0.7], [12, 74, 0.8], [13, 77, 0.8], [14, 79, 0.9],
  [16, 81, 1], [17, 79, 0.7], [18, 77, 0.7], [19, 79, 0.9], [21, 74, 0.7], [22, 77, 0.7], [23, 79, 0.8],
  [24, 72, 0.8], [25, 74, 0.8], [26, 77, 0.9], [28, 77, 1], [28.15, 81, 0.8], [28.3, 84, 0.8],
  [0, 53, 0.8], [4, 60, 0.6], [8, 50, 0.8], [12, 57, 0.6], [16, 53, 0.8], [20, 55, 0.6], [24, 48, 0.8], [28, 53, 0.9],
]

/** Tiếng xé giấy rồi một câu nhạc ngắn. Tính từ start, giây */
export function schedule(c: BaseAudioContext, start: number, rip: number, tune: number) {
  const master = c.createGain()
  master.gain.value = 0.85
  master.connect(c.destination)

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
  band.frequency.setValueAtTime(1800, start + rip)
  band.frequency.linearRampToValueAtTime(5200, start + rip + len)
  paper.connect(band).connect(master)
  paper.start(start + rip)

  const made = new Map<number, AudioBuffer>()
  for (const [beat, note, loud] of TUNE) {
    if (!made.has(note)) made.set(note, pluck(c, 440 * 2 ** ((note - 69) / 12)))
    const s = c.createBufferSource()
    s.buffer = made.get(note)!
    // Bù phần lẻ của chu kỳ để nốt cao không bị lệch giọng
    const freq = 440 * 2 ** ((note - 69) / 12)
    s.playbackRate.value = (freq * (Math.round(c.sampleRate / freq - 0.5) + 0.5)) / c.sampleRate
    const g = c.createGain()
    g.gain.value = loud * 0.75
    s.connect(g).connect(master)
    s.start(start + tune + beat * BEAT)
  }
}

/** Phải gọi ngay trong lúc khách bấm, trình duyệt mới cho kêu */
export function playOpening(calm: boolean) {
  if (!soundOn()) return
  stopSound()
  try {
    ctx = new AudioContext()
    ctx.resume().catch(() => {})
    schedule(ctx, ctx.currentTime + 0.03, calm ? 0 : 0.9, calm ? 0.4 : 1.75)
  } catch {
    // Không có tiếng thì bao vẫn bóc như thường
  }
}
