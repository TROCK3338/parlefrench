// Records microphone audio and encodes it as 16 kHz mono WAV (a format Gemini accepts natively).

const TARGET_RATE = 16000
const MAX_SECONDS = 120

export class WavRecorder {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private node: ScriptProcessorNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private chunks: Float32Array[] = []
  private inputRate = 48000
  private startedAt = 0
  private timer: number | null = null
  onLevel: (level: number) => void = () => {}
  onAutoStop: () => void = () => {}

  get recording() {
    return this.ctx !== null
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    })
    this.ctx = new AudioContext()
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    this.inputRate = this.ctx.sampleRate
    this.source = this.ctx.createMediaStreamSource(this.stream)
    this.node = this.ctx.createScriptProcessor(4096, 1, 1)
    this.chunks = []
    this.node.onaudioprocess = (e) => {
      const data = e.inputBuffer.getChannelData(0)
      this.chunks.push(new Float32Array(data))
      let sum = 0
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i]
      this.onLevel(Math.min(1, Math.sqrt(sum / data.length) * 6))
    }
    this.source.connect(this.node)
    this.node.connect(this.ctx.destination)
    this.startedAt = performance.now()
    this.timer = window.setTimeout(() => this.onAutoStop(), MAX_SECONDS * 1000)
  }

  /** Stops recording. Returns base64 WAV, or null if the clip was too short. */
  async stop(): Promise<{ base64: string; seconds: number } | null> {
    if (this.timer) window.clearTimeout(this.timer)
    const seconds = (performance.now() - this.startedAt) / 1000
    this.node?.disconnect()
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    await this.ctx?.close()
    this.ctx = null
    this.onLevel(0)
    if (seconds < 0.6 || !this.chunks.length) return null
    const merged = merge(this.chunks)
    const down = downsample(merged, this.inputRate, TARGET_RATE)
    return { base64: toBase64(encodeWav(down, TARGET_RATE)), seconds }
  }

  cancel() {
    void this.stop()
  }
}

function merge(chunks: Float32Array[]) {
  const len = chunks.reduce((n, c) => n + c.length, 0)
  const out = new Float32Array(len)
  let off = 0
  for (const c of chunks) {
    out.set(c, off)
    off += c.length
  }
  return out
}

function downsample(buf: Float32Array, from: number, to: number) {
  if (to >= from) return buf
  const ratio = from / to
  const out = new Float32Array(Math.floor(buf.length / ratio))
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(buf.length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j++) sum += buf[j]
    out[i] = sum / Math.max(1, end - start)
  }
  return out
}

function encodeWav(samples: Float32Array, rate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buffer)
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  w(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  w(8, 'WAVE')
  w(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  w(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Uint8Array(buffer)
}

function toBase64(bytes: Uint8Array) {
  let bin = ''
  const step = 0x8000
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, i + step))
  }
  return btoa(bin)
}
