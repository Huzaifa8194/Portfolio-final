// All synthesised. Off until asked for.
let ac, master, wind, windF, eng, engG, noiseB
export let on = false
export function toggle() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination); master.gain.value = 0
    noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const n = ac.createBufferSource(); n.buffer = noiseB; n.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .8; wind = ac.createGain(); wind.gain.value = 0; n.connect(windF).connect(wind).connect(master); n.start()
    eng = [ac.createOscillator(), ac.createOscillator()]; engG = ac.createGain(); engG.gain.value = 0; const f = ac.createBiquadFilter(); f.frequency.value = 620; eng.forEach((o, i) => { o.type = 'sawtooth'; o.detune.value = i * 14; o.connect(f); o.start() }); f.connect(engG).connect(master)
  }
  ac.resume(); on = !on; master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .08); return on
}
export function update(w, engine, vel) { if (!on) return; const t = ac.currentTime; wind.gain.setTargetAtTime(Math.min(.55, w * (.2 + vel * .4)), t, .1); windF.frequency.setTargetAtTime(280 + w * 700 + vel * 900, t, .12); engG.gain.setTargetAtTime(engine * .13, t, .1); eng.forEach((o, i) => o.frequency.setTargetAtTime((52 + engine * 46 + vel * 50) * (i ? 1.5 : 1), t, .15)) }
function burst(f, q, g, d, type = 'lowpass') { const t = ac.currentTime, n = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = noiseB; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f * .2), t + d); b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(b).connect(v).connect(master); n.start(t, Math.random(), d) }
function thump(a, b, g, d) { const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d * .6); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(master); o.start(t); o.stop(t + d) }
export function hit(kind) {
  if (!on) return
  if (kind === 'foot') { thump(110, 45, .35, .12); burst(900, .7, .12, .07) } else if (kind === 'line' || kind === 'snap') { burst(4200, 3, .35, .22, 'bandpass'); thump(600, 140, .2, .2) } else if (kind === 'jump' || kind === 'whiff' || kind === 'dash' || kind === 'pass' || kind === 'tunnel') burst(1600, 1.2, .5, .45, 'bandpass'); else if (kind === 'scrub') burst(2600, 1.5, .4, .35, 'bandpass'); else if (kind === 'smash') { burst(7000, .5, .8, .9, 'highpass'); thump(140, 32, .9, .6) } else { thump(170, 30, 1, .7); burst(1400, .6, .7, .3) }
}
