// Short original cues synthesized locally. No network request or audio asset.
let audio
let noise
export function unlockBattleAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    audio ??= new Audio()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch { /* Audio availability never blocks the battle. */ }
}

export function playBattleSound(kind) {
  if (audio?.state !== 'running') return
  const now = audio.currentTime
  const splash = kind === 'miss'
  const sunk = kind === 'sunk'
  const duration = splash ? .17 : sunk ? .34 : .19
  if (!noise) {
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .4), audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1
  }
  const waves = audio.createBufferSource(), filter = audio.createBiquadFilter(), output = audio.createGain()
  waves.buffer = noise
  filter.type = splash ? 'bandpass' : 'lowpass'
  filter.frequency.setValueAtTime(splash ? 1300 : 780, now)
  filter.frequency.exponentialRampToValueAtTime(splash ? 520 : 140, now + duration)
  output.gain.setValueAtTime(.001, now)
  output.gain.exponentialRampToValueAtTime(splash ? .092 : .17, now + .012)
  output.gain.exponentialRampToValueAtTime(.001, now + duration)
  waves.connect(filter).connect(output).connect(audio.destination)
  waves.start(now)
  waves.stop(now + duration)
  if (!splash) {
    const tone = audio.createOscillator(), bass = audio.createGain()
    tone.frequency.setValueAtTime(sunk ? 124 : 173, now)
    tone.frequency.exponentialRampToValueAtTime(sunk ? 44 : 69, now + duration)
    bass.gain.setValueAtTime(.095, now)
    bass.gain.exponentialRampToValueAtTime(.001, now + duration)
    tone.connect(bass).connect(audio.destination)
    tone.start(now)
    tone.stop(now + duration)
  }
}
