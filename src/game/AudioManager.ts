export class AudioManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.3
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
    return this.ctx
  }

  private getMaster(): GainNode {
    this.getCtx()
    return this.masterGain!
  }

  playShoot(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(800, now)
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.1)
    gain.gain.setValueAtTime(0.4, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.1)

    const noise = ctx.createOscillator()
    const noiseGain = ctx.createGain()
    noise.type = 'sawtooth'
    noise.frequency.setValueAtTime(200, now)
    noise.frequency.exponentialRampToValueAtTime(50, now + 0.05)
    noiseGain.gain.setValueAtTime(0.2, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.05)
    noise.connect(noiseGain)
    noiseGain.connect(this.getMaster())
    noise.start(now)
    noise.stop(now + 0.05)
  }

  playReload(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(300, now)
    osc.frequency.setValueAtTime(400, now + 0.1)
    osc.frequency.setValueAtTime(350, now + 0.2)
    gain.gain.setValueAtTime(0.2, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.3)
  }

  playHit(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(600, now)
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.08)
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.1)
  }

  playEnemyHurt(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(400, now)
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.15)
    gain.gain.setValueAtTime(0.25, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.2)
  }

  playEnemyDeath(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(500, now)
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.4)
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.5)
  }

  playPlayerHurt(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(200, now)
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.2)
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25)
    osc.connect(gain)
    gain.connect(this.getMaster())
    osc.start(now)
    osc.stop(now + 0.25)
  }

  playWin(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, now + i * 0.15)
      gain.gain.setValueAtTime(0.2, now + i * 0.15)
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.2)
      osc.connect(gain)
      gain.connect(this.getMaster())
      osc.start(now + i * 0.15)
      osc.stop(now + i * 0.15 + 0.2)
    })
  }

  playLose(): void {
    const ctx = this.getCtx()
    const now = ctx.currentTime
    const notes = [400, 350, 300, 200]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, now + i * 0.2)
      gain.gain.setValueAtTime(0.15, now + i * 0.2)
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.2 + 0.3)
      osc.connect(gain)
      gain.connect(this.getMaster())
      osc.start(now + i * 0.2)
      osc.stop(now + i * 0.2 + 0.3)
    })
  }

  destroy(): void {
    if (this.ctx) {
      this.ctx.close()
      this.ctx = null
      this.masterGain = null
    }
  }
}
