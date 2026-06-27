let audioCtx: AudioContext | null = null

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  return audioCtx
}

export function playClick() {
  try {
    const ctx = getAudioContext()

    // Short noise burst — subtle mechanical tick
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 20) * 0.15
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer

    // Highpass filter for a crisp tick
    const filter = ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.value = 2000

    const gain = ctx.createGain()
    gain.gain.value = 0.4

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    source.start()
  } catch {
    // Silently fail if audio isn't available
  }
}
