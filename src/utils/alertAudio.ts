let audioCtx: AudioContext | null = null
let sirenTimer: number | null = null
let isHighTone = true

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

function playBeep(freq: number, durationMs = 220) {
  const ctx = getAudioContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(freq, ctx.currentTime)

  gain.gain.setValueAtTime(0.001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start()
  osc.stop(ctx.currentTime + durationMs / 1000)
}

export function startAlertSiren() {
  stopAlertSiren()
  isHighTone = true

  try {
    playBeep(880, 240)
    sirenTimer = window.setInterval(() => {
      isHighTone = !isHighTone
      playBeep(isHighTone ? 880 : 660, 240)
    }, 340)
  } catch {
    // Ignore autoplay restriction errors if browser blocks audio before user gesture
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([300, 150, 300, 150, 450])
    } catch {
      // Vibration may be unsupported
    }
  }
}

export function stopAlertSiren() {
  if (sirenTimer !== null) {
    window.clearInterval(sirenTimer)
    sirenTimer = null
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0)
    } catch {
      // Ignore
    }
  }
}
