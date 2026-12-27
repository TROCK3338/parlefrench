// Free, offline French text-to-speech using the operating system's voices.

let cachedVoices: SpeechSynthesisVoice[] = []

export function frenchVoices(): SpeechSynthesisVoice[] {
  const all = window.speechSynthesis?.getVoices() ?? []
  cachedVoices = all.filter((v) => v.lang.toLowerCase().startsWith('fr'))
  return cachedVoices
}

export function onVoicesReady(cb: () => void) {
  if (!window.speechSynthesis) return () => {}
  window.speechSynthesis.addEventListener('voiceschanged', cb)
  return () => window.speechSynthesis.removeEventListener('voiceschanged', cb)
}

function pickVoice(preferredURI?: string) {
  const voices = cachedVoices.length ? cachedVoices : frenchVoices()
  return (
    voices.find((v) => v.voiceURI === preferredURI) ??
    voices.find((v) => v.lang === 'fr-CA') ??
    voices.find((v) => v.lang === 'fr-FR') ??
    voices[0]
  )
}

export interface SpeakOptions {
  voiceURI?: string
  rate?: number
  onEnd?: () => void
}

export function speak(text: string, opts: SpeakOptions = {}) {
  const synth = window.speechSynthesis
  if (!synth || !text.trim()) {
    opts.onEnd?.()
    return
  }
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voice = pickVoice(opts.voiceURI)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'fr-FR'
  u.rate = opts.rate ?? 0.95
  u.onend = () => opts.onEnd?.()
  u.onerror = () => opts.onEnd?.()
  synth.speak(u)
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel()
}
