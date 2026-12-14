import { ref } from 'vue'

const storageKey = 'mapgta6-sounds'

function initialSoundSetting() {
  try { return localStorage.getItem(storageKey) !== 'off' }
  catch { return true }
}

export const soundsEnabled = ref(initialSoundSetting())
let audio: AudioContext | undefined
let clickBuffer: AudioBuffer | undefined
let unlocking: Promise<void> | undefined
let lastHover = -Infinity

export function unlockUiSound(event: Event) {
  if (!event.isTrusted || !soundsEnabled.value || !window.AudioContext) return
  if (!audio) {
    try { audio = new AudioContext() }
    catch { return }
  }
  if (audio.state === 'running') return
  return unlocking ??= audio.resume().catch(() => {}).finally(() => { unlocking = undefined })
}

function tone(ctx: AudioContext, start: number, from: number, to: number, duration: number, volume: number) {
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration)
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.008)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(envelope).connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

function playClick(ctx: AudioContext, now: number) {
  const duration = 0.044
  if (!clickBuffer) {
    clickBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
    const samples = clickBuffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }

  const source = ctx.createBufferSource()
  source.buffer = clickBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1200
  filter.Q.value = 0.85
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0.0001, now)
  envelope.gain.exponentialRampToValueAtTime(0.075, now + 0.003)
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  source.connect(filter).connect(envelope).connect(ctx.destination)
  source.start(now)
}

export function playUiSound(kind: 'hover' | 'click', event?: Event) {
  if (!soundsEnabled.value) return

  const play = () => {
    if (!soundsEnabled.value || audio?.state !== 'running') return
    const now = audio.currentTime
    if (kind === 'hover') {
      if (now - lastHover < 0.075) return
      lastHover = now
      tone(audio, now, 560, 720, 0.058, 0.027)
    } else {
      playClick(audio, now)
    }
  }

  const pending = event && kind === 'click' ? unlockUiSound(event) : undefined
  if (pending) void pending.then(play)
  else play()
}

export function toggleUiSound(event: MouseEvent) {
  soundsEnabled.value = !soundsEnabled.value
  try { localStorage.setItem(storageKey, soundsEnabled.value ? 'on' : 'off') }
  catch {}
  if (soundsEnabled.value) playUiSound('click', event)
}

function soundControl(target: EventTarget | null) {
  return target instanceof Element ? target.closest('button:not(:disabled):not([aria-disabled="true"]), a[href]') : null
}

export function hoverUiControl(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const button = soundControl(event.target)
  if (button && button !== soundControl(event.relatedTarget)) playUiSound('hover')
}

export function clickUiControl(event: MouseEvent) {
  const button = soundControl(event.target)
  if (button && !button.hasAttribute('data-sound-toggle')) playUiSound('click', event)
}
