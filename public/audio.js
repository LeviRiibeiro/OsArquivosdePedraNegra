// Áudio 8-bit gerado em tempo real com Web Audio: nenhuma música vem de arquivo.
// Trilhas em Ré frígio / harmônico menor, com trítonos e ecos para o clima de horror cósmico.
(function () {
  const SETTINGS_KEY = 'pedranegra.audio.v1';
  const settings = Object.assign({ music: true, sfx: true }, safeParse(localStorage.getItem(SETTINGS_KEY)));
  function safeParse(s) { try { return JSON.parse(s) || {}; } catch { return {}; } }
  const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

  const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function hz(note) {
    const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
    const midi = (+m[2] + 1) * 12 + SEMI[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  const P = (s) => s.trim().split(/\s+/);

  let ctx = null, master, musicBus, sfxBus, echoIn, noiseBuf;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = settings.music ? 0.6 : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = settings.sfx ? 0.9 : 0; sfxBus.connect(master);
    // eco com filtro: dá a sensação de caverna/mar
    echoIn = ctx.createDelay(1.5); echoIn.delayTime.value = 0.36;
    const fb = ctx.createGain(); fb.gain.value = 0.42;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    echoIn.connect(lp); lp.connect(fb); fb.connect(echoIn); lp.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  // ---------- primitivas ----------
  function env(g, t, dur, vol, a, r) {
    const hold = Math.max(t + a, t + dur - r);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, hold);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
  }

  function tone({ type = 'square', f, f2, t, dur = 0.2, vol = 0.1, a = 0.005, r = 0.06, dest, echo = 0, lp, detune = 0 }) {
    const o = ctx.createOscillator();
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain();
    env(g, t, dur, vol, a, r);
    let node = o;
    if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); node = fl; }
    node.connect(g); g.connect(dest);
    if (echo) { const s = ctx.createGain(); s.gain.value = echo; g.connect(s); s.connect(echoIn); }
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise({ t, dur = 0.1, vol = 0.1, lp = 4000, hp = 0, dest, a = 0.002, r = 0.05, sweep }) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    let node = f;
    s.connect(f);
    if (hp) { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; f.connect(h); node = h; }
    const g = ctx.createGain(); env(g, t, dur, vol, a, r);
    node.connect(g); g.connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  // som contínuo (drone / chuva) que dura enquanto a trilha tocar
  function drone(dest, { type = 'sawtooth', note, vol = 0.05, lp = 400, lfo = 0.08, lfoDepth = 200, detune = 0, noiseBand }) {
    const nodes = [];
    let src;
    if (noiseBand) {
      src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    } else {
      src = ctx.createOscillator(); src.type = type; src.frequency.value = hz(note); src.detune.value = detune;
    }
    const f = ctx.createBiquadFilter();
    f.type = noiseBand ? 'bandpass' : 'lowpass';
    f.frequency.value = noiseBand || lp; f.Q.value = noiseBand ? 0.7 : 1;
    const l = ctx.createOscillator(); l.frequency.value = lfo;
    const ld = ctx.createGain(); ld.gain.value = lfoDepth;
    l.connect(ld); ld.connect(f.frequency);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(); l.start();
    nodes.push(src, l);
    return () => nodes.forEach((n) => { try { n.stop(); } catch {} });
  }

  // ---------- instrumentos ----------
  const I = {
    bass: (vol = 0.22, len = 3) => (n, t, s, d) => tone({ type: 'triangle', f: hz(n), t, dur: s * len, vol, r: 0.1, dest: d }),
    lead: (vol = 0.06, len = 3, echo = 0.5) => (n, t, s, d) => tone({ type: 'square', f: hz(n), t, dur: s * len, vol, a: 0.01, r: 0.12, dest: d, echo, lp: 2200 }),
    bell: (vol = 0.09, len = 6, echo = 0.6) => (n, t, s, d) => {
      tone({ type: 'triangle', f: hz(n), t, dur: s * len, vol, a: 0.002, r: s * len * 0.9, dest: d, echo });
      tone({ type: 'sine', f: hz(n) * 2.01, t, dur: s * 2, vol: vol * 0.4, a: 0.002, r: s * 1.8, dest: d });
    },
    arp: (vol = 0.03) => (n, t, s, d) => tone({ type: 'square', f: hz(n), t, dur: s * 0.9, vol, r: 0.04, dest: d, echo: 0.25, lp: 1800 }),
    pad: (vol = 0.035, len = 16) => (n, t, s, d) => {
      tone({ type: 'sawtooth', f: hz(n), t, dur: s * len, vol, a: s * 4, r: s * 6, dest: d, lp: 700, detune: -8 });
      tone({ type: 'sawtooth', f: hz(n), t, dur: s * len, vol, a: s * 4, r: s * 6, dest: d, lp: 700, detune: 9 });
    },
    tick: (vol = 0.025) => (n, t, s, d) => noise({ t, dur: 0.03, vol: n === 'X' ? vol * 1.8 : vol, lp: 9000, hp: 3000, dest: d }),
    kick: (vol = 0.35) => (n, t, s, d) => tone({ type: 'sine', f: 120, f2: 38, t, dur: 0.28, vol, a: 0.002, r: 0.2, dest: d }),
    wave: (vol = 0.07) => (n, t, s, d) => noise({ t, dur: s * 14, vol, lp: 900, sweep: 250, a: s * 5, r: s * 8, dest: d }),
  };

  // ---------- trilhas ----------
  const TRACKS = {
    title: {
      bpm: 58,
      drones: [{ note: 'D2', vol: 0.05, lp: 350 }, { note: 'A2', vol: 0.03, lp: 420, detune: 7, lfo: 0.05 }],
      ch: [
        { play: I.lead(0.055, 6), seq: P(`D4 . . . . . . . F4 . . . E4 . . . . . . . . . . . C#4 . . . . . . .
                                           D4 . . . . . . . Bb4 . . . A4 . . . . . . . G#4 . . . . . . . . . . .`) },
        { play: I.bass(0.18, 14), seq: P(`D2 . . . . . . . . . . . . . . . Bb1 . . . . . . . . . . . . . . .
                                           D2 . . . . . . . . . . . . . . . A1 . . . . . . . . . . . . . . .`) },
        { play: I.wave(0.06), seq: P(`x . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . x . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`) },
      ],
    },
    prologo: {
      bpm: 64,
      drones: [{ noiseBand: 2500, vol: 0.05, lfo: 0.1, lfoDepth: 600 }, { note: 'D2', vol: 0.035, lp: 300 }],
      ch: [
        { play: I.bell(0.08, 6), seq: P(`A4 . . . D5 . . . F5 . . . E5 . . . D5 . . . . . . . A4 . . . . . . .
                                          A4 . . . Bb4 . . . A4 . . . G4 . . . F4 . . . . . . . E4 . . . . . . .`) },
        { play: I.bass(0.16, 12), seq: P(`D2 . . . . . . . . . . . . . . . Bb1 . . . . . . . . . . . . . . . G1 . . . . . . . . . . . . . . . A1 . . . . . . . . . . . . . . .`) },
      ],
    },
    investigacao: {
      bpm: 74,
      drones: [{ note: 'D2', vol: 0.03, lp: 260, lfo: 0.06 }],
      ch: [
        { play: I.bass(0.2, 3), seq: P(`D2 . . . . . D2 . F2 . . . E2 . . . D2 . . . . . D2 . Bb1 . . . A1 . . .`) },
        { play: I.tick(0.02), seq: P(`X . . . x . . . x . . . x . . .`) },
        { play: I.arp(0.022), seq: P(`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
                                       D4 F4 A4 D5 A4 F4 D4 F4 A4 D5 A4 F4 Bb3 D4 F4 A4 E4 G4 Bb4 C#5 Bb4 G4 E4 G4 A3 C#4 E4 A4 E4 C#4 . .`) },
        { play: I.lead(0.045, 5), seq: P(`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
                                          . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
                                          A4 . . . . . . . Bb4 . . . A4 . . . G#4 . . . . . . . . . . . . . . .
                                          . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`) },
      ],
    },
    ritual: {
      bpm: 98,
      drones: [{ note: 'D2', vol: 0.05, lp: 500, lfo: 0.2, lfoDepth: 300 }, { note: 'G#2', vol: 0.035, lp: 450, lfo: 0.13 }],
      ch: [
        { play: I.bass(0.22, 1.6), seq: P(`D2 . D2 . D2 . D3 . Eb2 . Eb2 . D2 . C#2 .`) },
        { play: I.kick(0.3), seq: P(`k . . . . . . . k . . k . . . .`) },
        { play: I.tick(0.018), seq: P(`. . x . . . x . . . x . . . X .`) },
        { play: I.lead(0.05, 7, 0.6), seq: P(`A4 . . . . . . . G#4 . . . . . . . G4 . . . . . . . F#4 . . . . . . .
                                               F4 . . . . . . . . . . . . . . . E4 . . . Eb4 . . . D4 . . . . . . .`) },
        { play: I.pad(0.03, 30), seq: P(`D3 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . G#3 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`) },
      ],
    },
    // valsa de caixinha de música desafinada (compasso 3/4: 12 semicolcheias)
    sanatorio: {
      bpm: 88,
      drones: [{ noiseBand: 2200, vol: 0.025, lfo: 0.07, lfoDepth: 500 }, { note: 'D2', vol: 0.025, lp: 260 }],
      ch: [
        { play: I.bass(0.17, 8), seq: P(`D2 . . . . . . . . . . . A1 . . . . . . . . . . . Bb1 . . . . . . . . . . . A1 . . . . . . . . . . .`) },
        { play: I.arp(0.02), seq: P(`. . . . F3 . . . F3 . . . . . . . E3 . . . E3 . . . . . . . F3 . . . F3 . . . . . . . C#3 . . . C#3 . . .`) },
        { play: (n, t, s, d) => { I.bell(0.07, 7, 0.5)(n, t, s, d); tone({ type: 'triangle', f: hz(n) * 1.012, t, dur: s * 5, vol: 0.025, dest: d }); },
          seq: P(`A4 . . . . . . . D5 . . . C#5 . . . . . . . . . . . Bb4 . . . A4 . . . G4 . . . F4 . . . E4 . . . . . . .
                  A4 . . . . . . . D5 . . . E5 . . . . . . . F5 . . . E5 . . . . . . . D5 . . . C#5 . . . . . . . . . . .`) },
      ],
    },
    // tambores graves, chocalho, flauta pentatônica e insetos da noite
    selva: {
      bpm: 92,
      drones: [{ noiseBand: 6500, vol: 0.02, lfo: 3.1, lfoDepth: 1500 }, { note: 'D2', vol: 0.03, lp: 280, lfo: 0.05 }, { note: 'A2', vol: 0.018, lp: 300 }],
      ch: [
        { play: I.kick(0.26), seq: P(`k . . . . . k . . . k . . . . . k . . . . . k . . . k . k . . .`) },
        { play: I.tick(0.016), seq: P(`x . x x x . x x x . x x x . x x`) },
        { play: I.bass(0.16, 4), seq: P(`D2 . . . . . . . D2 . . . C2 . . . D2 . . . . . . . A1 . . . C2 . . .`) },
        { play: I.lead(0.045, 6, 0.6), seq: P(`D5 . . . . . . . F5 . . . G5 . . . A5 . . . . . . . . . . . . . . .
                                               C6 . . . A5 . . . G5 . . . F5 . . . D5 . . . . . . . . . . . . . . .`) },
      ],
    },
    fim: {
      bpm: 66,
      drones: [{ note: 'D2', vol: 0.03, lp: 300 }],
      ch: [
        { play: I.arp(0.03), seq: P(`D4 F#4 A4 D5 A4 F#4 D4 F#4 G3 B3 D4 G4 D4 B3 G3 B3 A3 C#4 E4 A4 E4 C#4 A3 C#4 D4 F#4 A4 D5 . . . .`) },
        { play: I.bell(0.06, 8), seq: P(`F#5 . . . . . . . E5 . . . D5 . . . . . . . . . . . A4 . . . . . . .`) },
        { play: I.bass(0.15, 14), seq: P(`D2 . . . . . . . . . . . . . . . G1 . . . . . . . A1 . . . . . . .`) },
        { play: I.wave(0.05), seq: P(`x . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`) },
      ],
    },
  };

  // ---------- sequenciador ----------
  let cur = null;
  let wanted = null;

  function stopMusic(fade = 1.2) {
    if (!cur) return;
    const old = cur; cur = null;
    clearInterval(old.timer);
    const now = ctx.currentTime;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setValueAtTime(old.gain.gain.value, now);
    old.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
    setTimeout(() => { old.stops.forEach((s) => s()); old.gain.disconnect(); }, fade * 1000 + 200);
  }

  function startMusic(name) {
    const track = TRACKS[name];
    if (!track) return;
    stopMusic();
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(1, now + 2);
    g.connect(musicBus);
    const stops = (track.drones || []).map((dr) => drone(g, dr));
    const state = { name, track, gain: g, stops, step: 0, next: now + 0.15, timer: null };
    const spb = 60 / track.bpm / 4; // duração de uma semicolcheia
    state.timer = setInterval(() => {
      while (state.next < ctx.currentTime + 0.2) {
        for (const c of track.ch) {
          const tok = c.seq[state.step % c.seq.length];
          if (tok !== '.') c.play(tok, state.next, spb, g);
        }
        state.step++; state.next += spb;
      }
    }, 30);
    cur = state;
  }

  // ---------- efeitos ----------
  let lastType = 0;
  const SFX = {
    type() { // máquina de escrever
      const t = ctx.currentTime;
      if (t - lastType < 0.045) return; lastType = t;
      tone({ type: 'square', f: 900 + Math.random() * 500, t, dur: 0.018, vol: 0.025, dest: sfxBus });
    },
    ui() { const t = ctx.currentTime; tone({ type: 'square', f: 660, t, dur: 0.04, vol: 0.05, dest: sfxBus }); },
    run() {
      const t = ctx.currentTime;
      tone({ type: 'square', f: 330, t, dur: 0.05, vol: 0.06, dest: sfxBus });
      tone({ type: 'square', f: 495, t: t + 0.05, dur: 0.06, vol: 0.05, dest: sfxBus });
    },
    results() {
      const t = ctx.currentTime;
      tone({ type: 'triangle', f: hz('A5'), t, dur: 0.12, vol: 0.08, dest: sfxBus });
      tone({ type: 'triangle', f: hz('D6'), t: t + 0.06, dur: 0.2, vol: 0.06, dest: sfxBus });
    },
    sqlError() {
      const t = ctx.currentTime;
      tone({ type: 'sawtooth', f: 140, f2: 70, t, dur: 0.3, vol: 0.08, dest: sfxBus, lp: 900 });
      tone({ type: 'square', f: 148, f2: 74, t, dur: 0.3, vol: 0.04, dest: sfxBus, lp: 700 });
    },
    correct() {
      const t = ctx.currentTime;
      ['D5', 'F5', 'A5', 'D6', 'A5', 'D6'].forEach((n, i) =>
        tone({ type: 'square', f: hz(n), t: t + i * 0.09, dur: i === 5 ? 0.6 : 0.12, vol: 0.07, dest: sfxBus, lp: 3000 }));
      tone({ type: 'triangle', f: hz('D3'), t, dur: 0.9, vol: 0.15, dest: sfxBus });
      noise({ t: t + 0.45, dur: 0.6, vol: 0.04, lp: 9000, hp: 5000, sweep: 12000, dest: sfxBus });
    },
    wrong() { // dissonância + ronco do abismo
      const t = ctx.currentTime;
      tone({ type: 'sawtooth', f: hz('D2'), f2: hz('D1'), t, dur: 1.1, vol: 0.11, dest: sfxBus, lp: 600 });
      tone({ type: 'sawtooth', f: hz('Eb2'), f2: hz('Eb1'), t, dur: 1.1, vol: 0.09, dest: sfxBus, lp: 600 });
      tone({ type: 'square', f: hz('G#4'), f2: hz('G#3'), t, dur: 0.5, vol: 0.03, dest: sfxBus });
      noise({ t, dur: 1.0, vol: 0.08, lp: 300, sweep: 80, dest: sfxBus });
    },
    chapter() { // sino grave
      const t = ctx.currentTime;
      [1, 2.76, 5.4].forEach((m, i) => tone({ type: 'sine', f: 98 * m, t, dur: 2.2 - i * 0.5, vol: 0.12 / (i + 1), a: 0.002, r: 2 - i * 0.5, dest: sfxBus }));
    },
    advance() { const t = ctx.currentTime; noise({ t, dur: 0.18, vol: 0.05, lp: 3000, sweep: 600, dest: sfxBus }); },
    knock() {
      const t = ctx.currentTime;
      [0, 0.28, 0.5].forEach((d) => {
        tone({ type: 'sine', f: 140, f2: 60, t: t + d, dur: 0.12, vol: 0.3, a: 0.001, r: 0.1, dest: sfxBus });
        noise({ t: t + d, dur: 0.05, vol: 0.08, lp: 900, dest: sfxBus });
      });
    },
    thunder() {
      const t = ctx.currentTime;
      noise({ t, dur: 2.6, vol: 0.22, lp: 700, sweep: 90, a: 0.02, r: 2.2, dest: sfxBus });
      noise({ t, dur: 0.25, vol: 0.12, lp: 5000, hp: 800, dest: sfxBus });
    },
    morse() { // um bip do telégrafo
      const t = ctx.currentTime;
      tone({ type: 'square', f: 820, t, dur: Math.random() > 0.6 ? 0.09 : 0.035, vol: 0.035, dest: sfxBus, lp: 2500 });
    },
    whoosh() { const t = ctx.currentTime; noise({ t, dur: 1.4, vol: 0.08, lp: 300, sweep: 3000, a: 0.6, r: 0.6, dest: sfxBus }); },
  };

  // o navegador só libera o áudio depois de um gesto do usuário
  const unlock = () => {
    if (!ensure()) return;
    if (wanted && (!cur || cur.name !== wanted)) startMusic(wanted);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  window.Sound = {
    music(name) {
      wanted = name;
      if (!ctx || ctx.state !== 'running') return; // começa no primeiro clique/tecla
      if (cur && cur.name === name) return;
      startMusic(name);
    },
    sfx(name) {
      if (!settings.sfx || !ctx || ctx.state !== 'running') return;
      SFX[name] && SFX[name]();
    },
    toggleMusic() {
      settings.music = !settings.music; saveSettings();
      if (ctx) musicBus.gain.setTargetAtTime(settings.music ? 0.6 : 0, ctx.currentTime, 0.1);
      return settings.music;
    },
    toggleSfx() {
      settings.sfx = !settings.sfx; saveSettings();
      if (ctx) sfxBus.gain.setTargetAtTime(settings.sfx ? 0.9 : 0, ctx.currentTime, 0.05);
      return settings.sfx;
    },
    get settings() { return { ...settings }; },
    get debug() { return { context: ctx ? ctx.state : 'não iniciado', track: cur ? cur.name : null }; },
  };
})();
