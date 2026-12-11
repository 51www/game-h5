import { ref } from 'vue'

export type SoundName = 'tap' | 'tick' | 'score' | 'match' | 'wrong' | 'boom' | 'win' | 'lose'

const MUTE_KEY = 'family-game-hub:muted'

/** 全局共享的静音状态（声音 + 震动） */
const muted = ref(localStorage.getItem(MUTE_KEY) === '1')

let ctx: AudioContext | null = null

interface Note {
  /** 频率 */
  f: number
  /** 起始偏移（秒） */
  t: number
  /** 时长（秒） */
  d: number
  type?: OscillatorType
  /** 音量 */
  v?: number
  /** 滑到的频率 */
  slide?: number
}

const RECIPES: Record<Exclude<SoundName, 'boom'>, Note[]> = {
  tap: [{ f: 760, t: 0, d: 0.06, type: 'triangle', v: 0.16 }],
  tick: [{ f: 1240, t: 0, d: 0.05, type: 'square', v: 0.07 }],
  score: [
    { f: 880, t: 0, d: 0.07, type: 'triangle', v: 0.18 },
    { f: 1320, t: 0.06, d: 0.1, type: 'triangle', v: 0.15 }
  ],
  match: [
    { f: 660, t: 0, d: 0.09, type: 'triangle', v: 0.16 },
    { f: 880, t: 0.07, d: 0.09, type: 'triangle', v: 0.16 },
    { f: 1100, t: 0.14, d: 0.16, type: 'triangle', v: 0.15 }
  ],
  wrong: [
    { f: 330, t: 0, d: 0.11, type: 'sawtooth', v: 0.09 },
    { f: 234, t: 0.1, d: 0.16, type: 'sawtooth', v: 0.09 }
  ],
  win: [
    { f: 523.25, t: 0, d: 0.12, type: 'triangle', v: 0.16 },
    { f: 659.25, t: 0.1, d: 0.12, type: 'triangle', v: 0.16 },
    { f: 783.99, t: 0.2, d: 0.12, type: 'triangle', v: 0.16 },
    { f: 1046.5, t: 0.3, d: 0.28, type: 'triangle', v: 0.18 }
  ],
  lose: [
    { f: 392, t: 0, d: 0.16, type: 'sine', v: 0.16 },
    { f: 311, t: 0.13, d: 0.16, type: 'sine', v: 0.15 },
    { f: 233, t: 0.26, d: 0.32, type: 'sine', v: 0.15 }
  ]
}

function ensureCtx(): AudioContext | null {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function playNotes(ac: AudioContext, notes: Note[]) {
  const now = ac.currentTime + 0.01

  for (const n of notes) {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    const start = now + n.t
    const end = start + n.d
    const vol = n.v ?? 0.16

    osc.type = n.type ?? 'triangle'
    osc.frequency.setValueAtTime(n.f, start)
    if (n.slide) osc.frequency.exponentialRampToValueAtTime(n.slide, end)

    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)

    osc.connect(gain).connect(ac.destination)
    osc.start(start)
    osc.stop(end + 0.02)
  }
}

function playBoom(ac: AudioContext) {
  const now = ac.currentTime + 0.01
  const duration = 0.6
  const len = Math.floor(ac.sampleRate * duration)
  const buffer = ac.createBuffer(1, len, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const decay = Math.pow(1 - i / len, 2.2)
    data[i] = (Math.random() * 2 - 1) * decay
  }

  const src = ac.createBufferSource()
  src.buffer = buffer

  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(1600, now)
  filter.frequency.exponentialRampToValueAtTime(90, now + duration)

  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.55, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  src.connect(filter).connect(gain).connect(ac.destination)
  src.start(now)

  // 低频下坠，增加"轰"的厚度
  const sub = ac.createOscillator()
  const subGain = ac.createGain()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(160, now)
  sub.frequency.exponentialRampToValueAtTime(40, now + 0.5)
  subGain.gain.setValueAtTime(0.3, now)
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55)
  sub.connect(subGain).connect(ac.destination)
  sub.start(now)
  sub.stop(now + 0.6)
}

/** 播放一个合成音效，静音时什么都不做 */
export function playSound(name: SoundName) {
  if (muted.value) return
  const ac = ensureCtx()
  if (!ac) return
  if (name === 'boom') playBoom(ac)
  else playNotes(ac, RECIPES[name])
}

/** 触发设备震动（静音时同样关闭） */
export function vibrate(pattern: number | number[]) {
  if (muted.value) return
  navigator.vibrate?.(pattern)
}

export function toggleMuted() {
  muted.value = !muted.value
  localStorage.setItem(MUTE_KEY, muted.value ? '1' : '0')
  // 打开音效时给一声轻反馈，让用户确认生效
  if (!muted.value) playSound('tap')
}

export function useSound() {
  return { muted, playSound, vibrate, toggleMuted }
}
