// Cenas em pixel art desenhadas à mão no canvas (192x108, ampliado com image-rendering: pixelated).
(function () {
  const W = 192, H = 108;

  const PAL = {
    sky: ['#05070c', '#080d17', '#0c1422', '#101b2c', '#15233a'],
    skyRitual: ['#0a0306', '#170609', '#24090c', '#2f1110', '#1c2a1a'],
    sea: ['#0a1a24', '#0d2430', '#11303d', '#1a4250'],
    foam: '#5e8d93',
    moon: '#e8e2c4', moonShade: '#b9b293',
    rock: '#15191c', rock2: '#21272b',
    wall: '#2a2622', wall2: '#1d1a17',
    wood: '#4a3424', wood2: '#33241a',
    glowG: '#7dffb0', glowY: '#ffd76a',
  };

  // gerador pseudoaleatório com semente, para as estrelas ficarem sempre no mesmo lugar
  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function make(ctx) {
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const p = (x, y, c) => r(x, y, 1, 1, c);
    const circle = (cx, cy, rad, c) => {
      for (let y = -rad; y <= rad; y++) {
        const w = Math.floor(Math.sqrt(rad * rad - y * y));
        r(cx - w, cy + y, w * 2 + 1, 1, c);
      }
    };
    return { r, p, circle };
  }

  function sky(d, colors, h = H) {
    const band = h / colors.length;
    colors.forEach((c, i) => {
      d.r(0, i * band, W, band + 1, c);
      // pontilhado entre faixas (dithering)
      if (i < colors.length - 1) for (let x = (i % 2); x < W; x += 2) d.p(x, Math.floor((i + 1) * band) - 1, colors[i + 1]);
    });
  }

  function stars(d, t, seed = 7, n = 45, maxY = 60) {
    const rand = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(rand() * W), y = Math.floor(rand() * maxY), ph = rand() * 6;
      const on = Math.sin(t * 2 + ph) > -0.3;
      d.p(x, y, on ? (rand() > 0.8 ? '#d9e4ff' : '#7c88a6') : '#2a3248');
    }
  }

  function moon(d, x, y, rad, color = PAL.moon, shade = PAL.moonShade) {
    d.circle(x, y, rad + 3, 'rgba(232,226,196,0.06)');
    d.circle(x, y, rad, color);
    d.circle(x + 2, y - 1, Math.max(1, rad >> 2), shade);
    d.circle(x - 3, y + 3, Math.max(1, rad >> 3), shade);
  }

  function sea(d, t, top, colors = PAL.sea) {
    const h = H - top;
    colors.forEach((c, i) => d.r(0, top + (i * h) / colors.length, W, h / colors.length + 1, c));
    for (let row = 0; row < 7; row++) {
      const y = top + 2 + row * Math.ceil(h / 7);
      for (let x = 0; x < W; x += 9) {
        const off = Math.round(Math.sin(t * 1.6 + x * 0.15 + row) * 2);
        if ((x / 9 + row) % 3 === 0) d.r(x + off + (row % 2) * 4, y, 4, 1, PAL.foam);
      }
    }
  }

  function moonReflection(d, t, x, top) {
    for (let i = 0; i < 9; i++) {
      const w = 10 - i, y = top + 2 + i * 3;
      d.r(x - w / 2 + Math.round(Math.sin(t * 2 + i) * 2), y, w, 1, 'rgba(232,226,196,0.35)');
    }
  }

  function tentacle(d, t, baseX, baseY, len, amp, color, phase = 0, thick = 4) {
    for (let i = 0; i < len; i++) {
      const k = i / len;
      const x = baseX + Math.sin(t * 1.3 + phase + i * 0.18) * amp * k;
      const y = baseY - i * 1.2;
      const rad = Math.max(1, Math.round(thick * (1 - k)));
      d.circle(Math.round(x), Math.round(y), rad, color);
      if (i % 5 === 2 && rad > 1) d.p(Math.round(x) + rad - 1, Math.round(y), '#6e5a7d');
    }
  }

  function lighthouse(d, t, x, baseY, lit) {
    d.r(x - 14, baseY - 2, 34, 10, PAL.rock2);
    d.r(x - 18, baseY + 4, 44, 12, PAL.rock);
    for (let i = 0; i < 34; i++) {
      const w = 10 - Math.floor(i / 8);
      const c = Math.floor(i / 6) % 2 ? '#c8c0a8' : '#8a3b33';
      d.r(x - w / 2 + 3, baseY - 2 - i, w, 1, c);
    }
    d.r(x - 3, baseY - 44, 12, 8, '#22282a');
    d.r(x - 1, baseY - 42, 8, 5, lit ? PAL.glowY : '#1a1d1e');
    d.r(x - 4, baseY - 46, 14, 2, '#3a3f40');
    d.r(x + 1, baseY - 49, 4, 3, '#3a3f40');
    if (lit) {
      const ang = (t * 0.9) % (Math.PI * 2);
      const dir = Math.cos(ang);
      const cx = x + 3, cy = baseY - 40;
      for (let i = 4; i < 90; i++) {
        const spread = i * 0.22;
        const bx = cx + dir * i;
        if (Math.abs(dir) < 0.15) break;
        d.r(bx, cy - spread / 2, 1, spread, `rgba(255,215,106,${0.18 * (1 - i / 90)})`);
      }
    }
  }

  function house(d, x, baseY, w, h, roof, lightOn, seed) {
    d.r(x, baseY - h, w, h, '#14161c');
    for (let i = 0; i < roof; i++) d.r(x - 1 + i, baseY - h - i, w + 2 - i * 2, 1, '#0e1014');
    const rand = rng(seed);
    for (let wy = baseY - h + 3; wy < baseY - 3; wy += 6) {
      for (let wx = x + 2; wx < x + w - 3; wx += 6) {
        d.r(wx, wy, 2, 3, lightOn && rand() > 0.55 ? PAL.glowY : '#0a0b0e');
      }
    }
  }

  function fog(d, t, y, alpha = 0.12) {
    for (let i = 0; i < 6; i++) {
      const x = ((t * 6 + i * 47) % (W + 60)) - 60;
      d.r(x, y + (i % 3) * 3, 50, 3, `rgba(160,180,175,${alpha})`);
    }
  }

  function eye(d, t, cx, cy, size) {
    const open = Math.max(0.05, Math.abs(Math.sin(t * 0.35)) ** 0.3);
    for (let y = -size; y <= size; y++) {
      const hy = y / (size * open);
      if (Math.abs(hy) > 1) continue;
      const w = Math.floor(size * 2.2 * Math.sqrt(1 - hy * hy));
      d.r(cx - w, cy + y, w * 2, 1, '#d9d29a');
    }
    if (open > 0.3) {
      const ir = Math.floor(size * 0.75 * Math.min(1, open));
      const look = Math.round(Math.sin(t * 0.5) * 4);
      d.circle(cx + look, cy, ir, '#3d9c5c');
      d.circle(cx + look, cy, ir - 2, '#62d184');
      d.r(cx + look - 1, cy - ir + 1, 2, ir * 2 - 1, '#050505');
    }
    d.circle(cx, cy, size * 3, 'rgba(125,255,176,0.04)');
  }

  function glowUnderwater(d, t, x, y, color = '125,255,176') {
    const pulse = 0.25 + 0.2 * Math.sin(t * 2.2);
    for (let i = 4; i > 0; i--) {
      d.circle(x, y, i * 4, `rgba(${color},${(pulse / i).toFixed(3)})`);
    }
  }

  // ---------------- cenas ----------------
  const SCENES = {
    titulo(d, t) {
      sky(d, PAL.sky, 70);
      stars(d, t, 3, 60);
      moon(d, 150, 22, 12);
      sea(d, t, 70);
      moonReflection(d, t, 150, 70);
      lighthouse(d, t, 22, 70, true);
      glowUnderwater(d, t, 100, 92);
      tentacle(d, t, 96, 108, 34, 9, '#1b1624', 0, 5);
      tentacle(d, t, 112, 108, 26, 7, '#211a2c', 2, 4);
    },
    estacao(d, t) {
      sky(d, PAL.sky, 75);
      stars(d, t, 11, 40, 50);
      moon(d, 30, 18, 8);
      d.r(0, 75, W, 33, '#121417');
      d.r(0, 86, W, 2, '#3a332c');
      for (let x = 2; x < W; x += 8) d.r(x, 88, 3, 2, '#2a241f');
      d.r(0, 95, W, 2, '#3a332c');
      // prédio da estação
      d.r(90, 44, 80, 31, '#2a2622');
      for (let i = 0; i < 10; i++) d.r(86 + i, 44 - i, 88 - i * 2, 1, '#191512');
      d.r(98, 54, 10, 12, PAL.glowY);
      d.r(102, 54, 1, 12, '#6a5420'); d.r(98, 60, 10, 1, '#6a5420');
      d.r(150, 54, 10, 12, '#0b0a09');
      d.r(122, 58, 14, 17, '#140f0b');
      d.r(112, 47, 34, 6, '#3d342c');
      d.r(115, 49, 28, 2, '#8a7a5c');
      // poste com luz trêmula
      const flick = Math.sin(t * 13) > -0.6;
      d.r(60, 48, 2, 27, '#222');
      d.r(57, 45, 8, 4, flick ? PAL.glowY : '#3a3a2a');
      if (flick) d.circle(61, 47, 10, 'rgba(255,215,106,0.07)');
      fog(d, t, 72);
    },
    farol(d, t) {
      sky(d, PAL.sky, 68);
      stars(d, t, 21, 50);
      moon(d, 160, 16, 9);
      sea(d, t, 68);
      lighthouse(d, t, 60, 76, true);
    },
    farol_apagado(d, t) {
      sky(d, PAL.sky, 68);
      stars(d, t, 21, 50);
      moon(d, 160, 16, 9, '#c9d8b8', '#9aae8c');
      sea(d, t, 68);
      lighthouse(d, t, 60, 76, false);
      glowUnderwater(d, t, 130, 88);
      glowUnderwater(d, t + 1.3, 158, 98);
    },
    biblioteca(d, t) {
      d.r(0, 0, W, H, PAL.wall2);
      for (let y = 0; y < 90; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) d.r(x, y, 11, 5, PAL.wall);
      // janela com lua
      d.r(140, 10, 34, 40, '#0b1220');
      d.circle(160, 24, 6, PAL.moon);
      d.r(156, 10, 2, 40, '#30261c'); d.r(140, 29, 34, 2, '#30261c');
      d.r(138, 8, 38, 2, '#30261c'); d.r(138, 50, 38, 2, '#30261c');
      // estantes
      const colors = ['#5b2a26', '#2f4a3a', '#6b5a2a', '#28344f', '#4a2f4f', '#7a6a50'];
      const rand = rng(9);
      for (let shelf = 0; shelf < 4; shelf++) {
        const y = 14 + shelf * 18;
        d.r(8, y + 14, 118, 3, PAL.wood);
        let x = 10;
        while (x < 122) {
          const bw = 2 + Math.floor(rand() * 3), bh = 9 + Math.floor(rand() * 5);
          d.r(x, y + 14 - bh, bw, bh, colors[Math.floor(rand() * colors.length)]);
          x += bw + (rand() > 0.85 ? 3 : 1);
        }
      }
      d.r(6, 10, 3, 82, PAL.wood2); d.r(125, 10, 3, 82, PAL.wood2);
      // mesa, livro aberto, vela
      d.r(0, 90, W, 18, '#1a120c');
      d.r(70, 86, 30, 5, '#d8cfae'); d.r(84, 86, 1, 5, '#8a826a');
      for (let i = 0; i < 4; i++) d.r(73, 87 + i, 9, 0.5, '#6a6250');
      d.r(130, 80, 4, 10, '#e9e2c9');
      const f = Math.sin(t * 9) > 0 ? 1 : 0;
      d.r(131, 76 - f, 2, 4 + f, PAL.glowY);
      d.p(131 + f, 75 - f, '#fff3b0');
      d.circle(132, 78, 16, 'rgba(255,215,106,0.06)');
      fog(d, t, 60, 0.05);
    },
    recife(d, t) {
      sky(d, PAL.sky, 56);
      stars(d, t, 31, 40, 45);
      moon(d, 40, 14, 7, '#cfe0c0', '#a5b896');
      sea(d, t, 56);
      glowUnderwater(d, t, 100, 80);
      const rocks = [[70, 62, 14, 8], [86, 58, 10, 12], [98, 63, 18, 7], [118, 60, 9, 10], [128, 64, 12, 6]];
      rocks.forEach(([x, y, w, h]) => { d.r(x, y, w, h, PAL.rock); d.r(x + 1, y, w - 3, 2, PAL.rock2); });
      // figura encapuzada no recife
      d.r(104, 52, 4, 11, '#050608');
      d.r(103, 50, 6, 4, '#050608');
      tentacle(d, t, 150, 108, 22, 6, '#1a1622', 1, 3);
    },
    cais(d, t) {
      sky(d, PAL.sky, 60);
      stars(d, t, 41, 40, 50);
      moon(d, 170, 14, 8);
      sea(d, t, 60);
      moonReflection(d, t, 170, 60);
      // píer
      d.r(0, 70, 92, 5, PAL.wood);
      for (let x = 0; x < 92; x += 6) d.r(x, 70, 1, 5, PAL.wood2);
      for (let x = 4; x < 92; x += 22) d.r(x, 75, 3, 33, PAL.wood2);
      // lampião
      d.r(80, 54, 2, 16, '#222');
      const fl = Math.sin(t * 11) > -0.5;
      d.r(78, 51, 6, 5, fl ? PAL.glowY : '#4a4430');
      d.circle(81, 54, 12, `rgba(255,215,106,${fl ? 0.08 : 0.03})`);
      // barco balançando
      const bob = Math.round(Math.sin(t * 1.4) * 1.5);
      const bx = 112, by = 76 + bob;
      d.r(bx, by, 50, 6, '#2d1f17');
      d.r(bx + 3, by + 6, 44, 3, '#1e1510');
      d.r(bx + 2, by + 1, 46, 1, '#7a2f28');
      d.r(bx + 24, by - 30, 2, 30, '#3a2a1e');
      d.r(bx + 8, by - 8, 14, 8, '#3d2d22');
      d.r(bx + 11, by - 6, 3, 3, fl ? PAL.glowG : '#244a35');
      d.r(bx + 26, by - 28, 16, 20, '#4c4a44');
    },
    vila(d, t) {
      sky(d, PAL.sky, 80);
      stars(d, t, 51, 45, 40);
      moon(d, 30, 16, 7);
      d.r(0, 80, W, 28, '#0c0e12');
      // igreja
      d.r(140, 34, 14, 46, '#14161c');
      for (let i = 0; i < 10; i++) d.r(141 + i / 2, 34 - i, 12 - i, 1, '#0e1014');
      d.r(146, 18, 2, 8, '#14161c'); d.r(144, 20, 6, 2, '#14161c');
      d.r(145, 44, 4, 6, '#2a2012');
      house(d, 8, 80, 26, 22, 8, true, 1);
      house(d, 38, 80, 20, 28, 7, true, 2);
      house(d, 62, 80, 30, 18, 9, true, 3);
      house(d, 96, 80, 22, 24, 7, true, 4);
      house(d, 160, 80, 28, 20, 8, true, 5);
      // figuras paradas na rua
      [[70, 88], [118, 92], [128, 90]].forEach(([x, y], i) => {
        d.r(x, y - 9, 3, 9, '#040506'); d.r(x, y - 11, 3, 2, '#040506');
        if (Math.sin(t * 0.7 + i * 2) > 0.85) d.p(x + 1, y - 10, PAL.glowG);
      });
      fog(d, t, 78, 0.14);
      fog(d, t * 1.3, 92, 0.1);
    },
    mansao(d, t) {
      sky(d, PAL.sky, 108);
      stars(d, t, 61, 55, 70);
      moon(d, 150, 26, 16, '#d6e3c2', '#aabb98');
      // colina
      for (let x = 0; x < W; x++) {
        const hgt = 30 + Math.round(Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11) * 2);
        d.r(x, H - hgt, 1, hgt, '#0a0c0f');
      }
      // solar
      const mx = 40, my = 58;
      d.r(mx, my, 60, 26, '#111317');
      for (let i = 0; i < 12; i++) d.r(mx - 3 + i, my - i, 66 - i * 2, 1, '#0b0c0f');
      d.r(mx + 26, my - 24, 8, 14, '#111317');
      for (let wx = mx + 5; wx < mx + 56; wx += 10) d.r(wx, my + 6, 4, 6, '#06070a');
      const g = 0.6 + 0.4 * Math.sin(t * 1.5);
      d.r(mx + 25, my + 6, 4, 6, `rgba(125,255,176,${g})`);
      d.circle(mx + 27, my + 9, 9, `rgba(125,255,176,${(g * 0.08).toFixed(3)})`);
      // árvore torta
      d.r(130, 62, 3, 24, '#07080a');
      [[124, 62, 8], [132, 58, 10], [127, 55, 4]].forEach(([x, y, w]) => d.r(x, y, w, 1, '#07080a'));
      fog(d, t, 88, 0.1);
    },
    ritual(d, t) {
      sky(d, PAL.skyRitual, 64);
      stars(d, t, 71, 30, 50);
      eye(d, t, 96, 26, 10);
      sea(d, t, 64, ['#0b1612', '#0e1f18', '#13291f', '#1a3527']);
      glowUnderwater(d, t, 96, 80);
      tentacle(d, t, 40, 108, 40, 10, '#160f1c', 0, 6);
      tentacle(d, t, 150, 108, 44, 12, '#1a1222', 1.7, 6);
      tentacle(d, t, 75, 108, 24, 6, '#120d18', 3.1, 4);
      tentacle(d, t, 120, 108, 28, 8, '#120d18', 4.2, 4);
      // recife com figura de braços abertos
      d.r(86, 66, 22, 5, PAL.rock); d.r(88, 65, 16, 2, PAL.rock2);
      d.r(95, 55, 4, 11, '#040506'); d.r(94, 53, 6, 3, '#040506');
      const arm = Math.round(Math.sin(t * 2) * 1);
      d.r(89, 57 + arm, 6, 1, '#040506'); d.r(99, 57 - arm, 6, 1, '#040506');
    },
  };
  // ---------------- cenas do prólogo ----------------
  SCENES.escritorio = function (d, t) {
    d.r(0, 0, W, H, '#1a1411');
    for (let x = 0; x < W; x += 8) d.r(x, 0, 3, 80, '#1f1813');
    // janela com chuva
    const bolt = t % 8;
    const flash = bolt < 0.12 || (bolt > 0.22 && bolt < 0.3);
    const cycle = Math.floor(t / 8);
    if (flash && d.lastBolt !== cycle) { d.lastBolt = cycle; window.Scene.onLightning && window.Scene.onLightning(); }
    d.r(118, 8, 60, 56, flash ? '#c9d6ee' : '#0a101c');
    if (!flash) {
      // telhados do Rio lá fora
      [[118, 50, 14, 14], [134, 44, 10, 20], [146, 52, 16, 12], [164, 46, 14, 18]].forEach(([x, y, w, h]) => d.r(x, y, w, h, '#060a12'));
      d.r(150, 55, 2, 2, PAL.glowY);
    }
    const rand = rng(5);
    for (let i = 0; i < 38; i++) {
      const x = 118 + Math.floor(rand() * 60);
      const y = 8 + ((rand() * 56 + t * 90) % 56);
      d.r(x - Math.floor((y - 8) / 12), y, 1, 3, flash ? '#8fa4c8' : '#4d6a8c');
    }
    d.r(146, 8, 3, 56, '#3a2a1e'); d.r(118, 34, 60, 3, '#3a2a1e');
    d.r(115, 5, 66, 3, '#3a2a1e'); d.r(115, 64, 66, 4, '#4a3626');
    d.r(115, 5, 3, 62, '#3a2a1e'); d.r(178, 5, 3, 62, '#3a2a1e');
    // estante à esquerda
    d.r(4, 10, 40, 70, '#24190f');
    const cols = ['#5b2a26', '#2f4a3a', '#6b5a2a', '#28344f', '#4a2f4f'];
    for (let s = 0; s < 4; s++) {
      let x = 7;
      while (x < 40) { const w = 2 + Math.floor(rand() * 2); d.r(x, 14 + s * 17, w, 12, cols[Math.floor(rand() * cols.length)]); x += w + 1; }
      d.r(4, 26 + s * 17, 40, 2, '#3a2a1e');
    }
    // mesa
    d.r(0, 80, W, 28, '#2b1d14');
    d.r(0, 80, W, 2, '#4a3424');
    // luminária verde de banqueiro
    d.circle(70, 82, 22, 'rgba(255,215,106,0.08)');
    d.circle(70, 82, 12, 'rgba(255,215,106,0.08)');
    d.r(64, 77, 12, 3, '#6b5a2a'); d.r(69, 66, 2, 11, '#8a7a4a');
    d.r(60, 62, 20, 5, '#2f6b45'); d.r(62, 61, 16, 1, '#3f8f63');
    d.r(62, 67, 16, 1, PAL.glowY);
    // papéis e o telegrama amarelado
    d.r(86, 84, 18, 4, '#cfc6a8'); d.r(88, 83, 18, 4, '#ddd4b4');
    d.r(40, 86, 16, 11, '#d9c98a'); d.r(42, 88, 10, 1, '#8a7a4a'); d.r(42, 90, 12, 1, '#8a7a4a'); d.r(42, 92, 7, 1, '#8a7a4a');
    // xícara fumegando
    d.r(108, 82, 6, 6, '#c8c0a8'); d.r(114, 83, 2, 3, '#c8c0a8');
    for (let i = 0; i < 3; i++) d.p(110 + Math.round(Math.sin(t * 3 + i) * 1), 79 - i * 2, 'rgba(220,220,220,0.4)');
    if (flash) d.r(0, 0, W, H, 'rgba(200,215,255,0.12)');
  };

  SCENES.trem = function (d, t) {
    sky(d, PAL.sky, 58);
    stars(d, t, 91, 40, 45);
    moon(d, 34, 16, 8);
    sea(d, t, 58);
    moonReflection(d, t, 34, 58);
    // colinas distantes passando devagar
    for (let x = 0; x < W; x++) {
      const h = 6 + Math.round(Math.sin((x + t * 6) * 0.045) * 3 + Math.sin((x + t * 6) * 0.13) * 1.5);
      d.r(x, 76 - h, 1, h, '#0b1119');
    }
    d.r(0, 76, W, 32, '#0d0f12');
    // trilho e dormentes passando rápido
    d.r(0, 90, W, 1, '#4a4038');
    for (let i = 0; i < 30; i++) { const x = ((i * 8 - t * 70) % (W + 8) + W + 8) % (W + 8) - 8; d.r(x, 91, 4, 2, '#2a231d'); }
    // postes de telégrafo
    for (let i = 0; i < 3; i++) {
      const x = ((i * 90 - t * 55) % (W + 90) + W + 90) % (W + 90) - 20;
      d.r(x, 56, 2, 36, '#07080a'); d.r(x - 4, 58, 10, 1, '#07080a');
    }
    const jig = Math.round(Math.sin(t * 14) * 0.5);
    // vagões com janelas acesas
    for (let c = 0; c < 2; c++) {
      const x = 14 + c * 52;
      d.r(x, 70 + jig, 48, 18, '#141518'); d.r(x - 1, 68 + jig, 50, 2, '#1d1e22');
      for (let w = 0; w < 5; w++) d.r(x + 4 + w * 9, 73 + jig, 5, 5, (w + c) % 4 === 1 ? '#0a0a0b' : PAL.glowY);
      [x + 6, x + 40].forEach((wx) => d.circle(wx, 89, 2, '#2a2a2e'));
    }
    // locomotiva
    const lx = 120;
    d.r(lx, 66 + jig, 44, 22, '#101114');
    d.r(lx + 30, 58 + jig, 14, 10, '#101114');
    d.r(lx + 33, 61 + jig, 6, 4, PAL.glowY);
    d.r(lx + 6, 56 + jig, 5, 10, '#18191c');
    d.r(lx + 44, 76 + jig, 4, 10, '#18191c');
    d.r(lx + 46, 72 + jig, 2, 3, '#fff3b0');
    for (let x = 0; x < 30; x++) d.r(lx + 48 + x, 72 + jig - x * 0.15, 1, 3 + x * 0.3, `rgba(255,215,106,${0.18 - x * 0.006})`);
    [lx + 8, lx + 20, lx + 34].forEach((wx) => d.circle(wx, 88, 3, '#2a2a2e'));
    // fumaça indo para trás
    for (let k = 0; k < 7; k++) {
      const prog = ((t * 0.9 + k / 7) % 1);
      const sx = lx + 8 - prog * 90, sy = 52 - prog * 22 - Math.sin(prog * 6 + k) * 2;
      d.circle(Math.round(sx), Math.round(sy), Math.round(2 + prog * 5), `rgba(120,124,130,${(0.45 * (1 - prog)).toFixed(2)})`);
    }
  };

  SCENES.chegada = function (d, t) {
    sky(d, ['#090c17', '#121729', '#231d33', '#3d2636', '#5c3236'], 54);
    stars(d, t, 101, 30, 30);
    sea(d, t, 54);
    // o Recife Negro: mancha escura no mar
    for (let y = -3; y <= 3; y++) d.r(128 - (10 - Math.abs(y) * 2), 70 + y, (10 - Math.abs(y) * 2) * 2, 1, '#05080a');
    glowUnderwater(d, t, 128, 72);
    // farol distante
    d.r(170, 52, 10, 5, PAL.rock);
    d.r(174, 40, 3, 12, '#b9b29a'); d.r(174, 44, 3, 2, '#8a3b33'); d.r(173, 38, 5, 3, PAL.glowY);
    const dir = Math.cos(t * 0.9);
    if (Math.abs(dir) > 0.2) for (let i = 3; i < 34; i++) d.r(175 + dir * i, 39 - i * 0.08, 1, 1 + i * 0.12, `rgba(255,215,106,${0.2 * (1 - i / 34)})`);
    // encosta com a vila
    for (let x = 0; x < 120; x++) {
      const h = Math.round(46 - x * 0.28 + Math.sin(x * 0.2) * 1.5);
      d.r(x, H - h, 1, h, '#0b0d10');
    }
    house(d, 20, 72, 10, 8, 4, true, 11);
    house(d, 34, 75, 12, 7, 4, true, 12);
    house(d, 50, 78, 9, 8, 4, true, 13);
    house(d, 64, 82, 12, 7, 4, true, 14);
    d.r(42, 56, 4, 16, '#0d0f13'); d.r(43, 52, 2, 4, '#0d0f13');
    // o investigador de costas, com chapéu e mala
    const x = 96, base = 100, ink = '#020203', rim = '#3d7a5e';
    d.r(x + 1, base - 5, 1, 5, ink); d.r(x + 4, base - 5, 1, 5, ink);      // pernas
    d.r(x, base - 15, 6, 10, ink); d.r(x - 1, base - 9, 8, 4, ink);       // sobretudo
    d.r(x + 1, base - 18, 4, 3, ink);                                     // cabeça
    d.r(x - 1, base - 19, 8, 1, ink); d.r(x + 1, base - 22, 4, 3, ink);   // chapéu
    d.r(x + 6, base - 15, 1, 6, rim); d.r(x + 7, base - 9, 1, 4, rim);    // contorno do brilho do mar
    d.r(x + 5, base - 18, 1, 3, rim); d.r(x + 7, base - 19, 1, 1, rim); d.r(x + 5, base - 22, 1, 3, rim);
    d.r(x + 8, base - 6, 5, 4, '#3a2817'); d.r(x + 10, base - 7, 2, 1, '#3a2817'); // mala
    fog(d, t, 80, 0.1);
  };

  // ================= CASO 2: SANATÓRIO =================
  function rain(d, t, x0, y0, w, h, color = '#4d6a8c', n = 40, seed = 3) {
    const rand = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(rand() * w);
      const y = y0 + ((rand() * h + t * 90) % h);
      d.r(x - Math.floor((y - y0) / 14), y, 1, 3, color);
    }
  }
  function flicker(t, speed = 13, threshold = -0.75) { return Math.sin(t * speed) + Math.sin(t * 7.3) * 0.5 > threshold; }

  SCENES.sanatorio = function (d, t) {
    sky(d, ['#07090d', '#0c1016', '#11161e', '#171d26', '#1d232c'], 108);
    moon(d, 160, 18, 7, '#cfd6c8', '#a8b0a0');
    // pinheiros ao fundo
    for (let i = 0; i < 14; i++) {
      const x = i * 15 - 4, h = 22 + (i * 7) % 12;
      for (let k = 0; k < h; k++) d.r(x + 6 - Math.floor(k / 3), 82 - k, Math.floor(k / 3) * 2 + 1, 1, '#0a0f0c');
    }
    // prédio de três alas
    d.r(30, 46, 132, 40, '#24201f');
    d.r(76, 32, 40, 54, '#2a2524');
    for (let i = 0; i < 10; i++) d.r(72 + i, 32 - i, 48 - i * 2, 1, '#171413');
    d.r(94, 14, 4, 10, '#171413'); d.r(92, 13, 8, 2, '#171413');
    for (let i = 0; i < 6; i++) d.r(26 + i, 46 - i, 140 - i * 2, 1, '#171413');
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        const x = 36 + col * 10.5, y = 52 + row * 10;
        if (x > 74 && x < 116) continue;
        const lit = col === 10 && row === 0 && flicker(t, 3, -1.2);
        d.r(x, y, 4, 6, lit ? PAL.glowY : '#0d0e10');
      }
    }
    d.r(90, 64, 12, 22, '#120f0d'); d.r(95, 64, 1, 22, '#2a2420');
    d.r(84, 40, 24, 4, '#3a3330'); d.r(87, 41, 18, 2, '#8a8070');
    d.r(0, 86, W, 22, '#0d100e');
    d.r(92, 86, 8, 22, '#1a1a18');
    rain(d, t, 0, 0, W, 108, 'rgba(110,130,150,0.45)', 50, 8);
    fog(d, t, 80, 0.16);
    fog(d, t * 0.7, 94, 0.12);
  };

  SCENES.corredor = function (d, t) {
    d.r(0, 0, W, H, '#14120f');
    // perspectiva do corredor
    for (let i = 0; i < 40; i++) {
      const k = i / 40;
      const x0 = Math.round(96 - 90 * (1 - k)), x1 = Math.round(96 + 90 * (1 - k));
      const yTop = Math.round(10 + 34 * k), yBot = Math.round(104 - 44 * k);
      d.r(x0, yBot, x1 - x0, 1, i % 4 === 0 ? '#2a2520' : '#211d19');
      d.r(x0, yTop, x1 - x0, 1, '#0e0c0a');
    }
    // paredes com azulejo verde-hospital até a metade
    for (let x = 0; x < 72; x++) {
      const k = x / 72;
      const top = Math.round(10 + 34 * k), bot = Math.round(104 - 44 * k);
      const mid = Math.round(top + (bot - top) * 0.55);
      d.r(x, top, 1, mid - top, '#2c2822');
      d.r(x, mid, 1, bot - mid, '#26392f');
      d.r(W - 1 - x, top, 1, mid - top, '#2c2822');
      d.r(W - 1 - x, mid, 1, bot - mid, '#26392f');
    }
    // portas numeradas
    [[8, 30, 14, 52], [40, 38, 9, 34], [60, 42, 5, 22]].forEach(([x, y, w, h]) => {
      d.r(x, y, w, h, '#3a2a1e'); d.r(W - x - w, y, w, h, '#3a2a1e');
      d.r(x + w - 3, y + h / 2, 1, 2, '#c8b070'); d.r(W - x - w + 2, y + h / 2, 1, 2, '#c8b070');
    });
    d.r(84, 44, 24, 16, '#050505');
    // lâmpadas pendentes, uma piscando
    [[96, 14, 8], [96, 30, 5]].forEach(([x, y, s], i) => {
      const on = i === 0 ? flicker(t, 17, -0.9) : true;
      d.r(x, 0, 1, y, '#333');
      d.r(x - s / 2, y, s, 2, '#3a3a30');
      if (on) { d.r(x - 1, y + 2, 3, 2, PAL.glowY); d.circle(x, y + 8, s * 3, 'rgba(255,215,106,0.05)'); }
    });
    // silhueta no fundo, aparece de vez em quando
    if (Math.sin(t * 0.6) > 0.6) { d.r(94, 46, 4, 12, '#000'); d.r(95, 44, 2, 2, '#000'); }
    if (!flicker(t, 17, -0.9)) d.r(0, 0, W, H, 'rgba(0,0,0,0.35)');
  };

  SCENES.quarto = function (d, t) {
    d.r(0, 0, W, H, '#1b1a1d');
    for (let x = 0; x < W; x += 12) d.r(x, 0, 1, 78, '#211f23');
    // janela gradeada com lua
    d.r(120, 12, 40, 34, '#0a1020');
    moon(d, 146, 24, 5, '#d6dcc8', '#a8ae9a');
    rain(d, t, 120, 12, 40, 34, '#4d6a8c', 14, 4);
    for (let x = 124; x < 160; x += 6) d.r(x, 12, 1, 34, '#3a3a3a');
    d.r(118, 10, 44, 2, '#2a2a2a'); d.r(118, 46, 44, 3, '#2a2a2a');
    // feixe de luar no chão
    for (let i = 0; i < 24; i++) d.r(108 - i, 80 + i * 0.6, 40, 1, 'rgba(200,210,230,0.05)');
    d.r(0, 78, W, 30, '#151417');
    // cama de ferro com paciente
    d.r(24, 66, 70, 14, '#d6d2c6'); d.r(24, 64, 70, 3, '#e8e4da');
    d.r(20, 52, 3, 34, '#4a4a4a'); d.r(94, 60, 3, 26, '#4a4a4a');
    for (let x = 22; x < 94; x += 5) d.r(x, 80, 1, 6, '#3a3a3a');
    d.r(28, 60, 14, 6, '#efece4');
    const breathe = Math.round(Math.sin(t * 1.4));
    d.r(30, 58, 8, 5, '#c9a98a');
    d.r(44, 62 - breathe, 40, 5, '#9aa3ad');
    // criado-mudo, copo de tintura verde
    d.r(100, 66, 12, 14, '#3a2a1e');
    d.r(104, 61, 3, 5, '#2f6b45'); d.p(105, 60, '#7dffb0');
    // sombra na parede que não pertence a ninguém
    const sx = 60 + Math.round(Math.sin(t * 0.4) * 6);
    d.r(sx, 18, 10, 30, 'rgba(0,0,0,0.25)'); d.circle(sx + 5, 16, 5, 'rgba(0,0,0,0.25)');
  };

  SCENES.consultorio = function (d, t) {
    d.r(0, 0, W, H, '#1a1d1b');
    for (let y = 0; y < 70; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < W; x += 16) d.r(x, y, 15, 7, '#1f2320');
    // armário de vidro com frascos
    d.r(8, 10, 60, 62, '#2a2420'); d.r(11, 13, 54, 56, '#0e1412');
    const cores = ['#2f6b45', '#6b5a2a', '#5b2a26', '#2f6b45', '#28344f', '#2f6b45'];
    for (let s = 0; s < 3; s++) {
      d.r(11, 30 + s * 18, 54, 2, '#3a3028');
      for (let i = 0; i < 6; i++) {
        const c = cores[(i + s) % cores.length];
        const h = 6 + ((i * 3 + s) % 5);
        d.r(14 + i * 8, 30 + s * 18 - h, 5, h, c);
        if (c === '#2f6b45' && Math.sin(t * 2 + i + s) > 0.7) d.p(15 + i * 8, 30 + s * 18 - h + 1, '#7dffb0');
      }
    }
    // mesa com alambique borbulhando
    d.r(80, 76, 108, 6, '#3a2a1e'); d.r(84, 82, 4, 26, '#2a1d14'); d.r(180, 82, 4, 26, '#2a1d14');
    d.circle(120, 66, 9, '#244a35'); d.circle(120, 66, 7, '#2f6b45');
    for (let i = 0; i < 4; i++) {
      const by = 66 - ((t * 12 + i * 4) % 14);
      d.p(117 + (i * 3) % 7, Math.round(by), '#7dffb0');
    }
    d.r(119, 50, 2, 8, '#8a9a90'); d.r(121, 50, 22, 2, '#8a9a90'); d.r(141, 50, 2, 16, '#8a9a90');
    d.r(137, 66, 10, 10, '#244a35');
    d.r(160, 70, 12, 6, '#d8cfae');
    // lampião de mesa
    d.r(98, 68, 6, 8, '#6b5a2a'); d.r(99, 64, 4, 4, flicker(t, 9, -1.2) ? PAL.glowY : '#6a5420');
    d.circle(101, 66, 18, 'rgba(255,215,106,0.05)');
    d.circle(120, 66, 22, `rgba(125,255,176,${(0.05 + 0.03 * Math.sin(t * 2)).toFixed(3)})`);
    d.r(0, 82, 80, 26, '#121513');
  };

  SCENES.porao = function (d, t) {
    d.r(0, 0, W, H, '#0b0b0d');
    for (let y = 0; y < H; y += 7) for (let x = (y / 7) % 2 ? 0 : 9; x < W; x += 18) d.r(x, y, 17, 6, '#121215');
    // arcos de pedra
    [20, 172].forEach((x) => { d.r(x - 4, 0, 8, 90, '#18181c'); });
    // poço de pedra com luz verde
    const pulse = 0.5 + 0.5 * Math.sin(t * 2);
    d.r(70, 70, 52, 14, '#2a2a2e'); d.r(66, 66, 60, 5, '#34343a');
    for (let x = 68; x < 124; x += 8) d.r(x, 71, 1, 13, '#1a1a1e');
    d.r(72, 64, 48, 3, `rgba(125,255,176,${(0.5 + pulse * 0.4).toFixed(2)})`);
    for (let i = 0; i < 40; i++) {
      const w = 48 - i * 0.6;
      d.r(96 - w / 2, 64 - i, w, 1, `rgba(125,255,176,${(0.12 * (1 - i / 40) * (0.6 + pulse * 0.4)).toFixed(3)})`);
    }
    // círculo de sal no chão
    for (let a = 0; a < 40; a++) {
      const ang = (a / 40) * Math.PI * 2;
      d.p(96 + Math.round(Math.cos(ang) * 60), 92 + Math.round(Math.sin(ang) * 9), '#c8c8c0');
    }
    // figuras: enfermeira cantando e vigia
    const sway = Math.round(Math.sin(t * 2) * 1);
    d.r(52 + sway, 64, 7, 22, '#e6e2d8'); d.r(53 + sway, 58, 5, 6, '#c9a98a'); d.r(51 + sway, 56, 9, 4, '#e6e2d8');
    d.r(138, 62, 8, 24, '#0e0e10'); d.r(139, 57, 6, 5, '#0e0e10');
    // tentáculo saindo do poço
    tentacle(d, t, 100, 66, 26, 7, '#1d2a22', 0.5, 3);
    d.circle(96, 66, 30, `rgba(125,255,176,${(0.04 * pulse).toFixed(3)})`);
  };

  // ================= CASO 3: AMAZÔNIA =================
  function jungleLayer(d, t, y, color, seed, amp = 8, speed = 0, bottom = H) {
    const rand = rng(seed);
    const bumps = [];
    for (let i = 0; i < 16; i++) bumps.push(rand() * amp);
    for (let x = 0; x < W; x++) {
      const k = ((x + t * speed) / 12);
      const i = Math.floor(k) % 16, f = k - Math.floor(k);
      const h = bumps[(i + 16) % 16] * (1 - f) + bumps[(i + 17) % 16] * f + Math.sin(x * 0.5) * 1.2;
      d.r(x, y - h, 1, bottom - y + h, color);
    }
  }
  function fireflies(d, t, n = 12, seed = 77, y0 = 30, h = 60) {
    const rand = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (rand() * W + Math.sin(t * 0.7 + i) * 6) % W;
      const y = y0 + rand() * h + Math.cos(t * 0.9 + i * 2) * 3;
      if (Math.sin(t * 2.5 + i * 1.7) > 0.2) d.p(Math.round(x), Math.round(y), '#d8ff7a');
    }
  }

  SCENES.manaus = function (d, t) {
    sky(d, ['#140c14', '#2a1420', '#4a2028', '#7a3a2c', '#a35a34'], 60);
    d.circle(150, 52, 10, '#e6a85a');
    sea(d, t, 60, ['#2a1c18', '#231814', '#1c1410', '#16100c']);
    for (let i = 0; i < 9; i++) d.r(150 - 10 + i * 2.5, 62 + i * 3, 20 - i * 2, 1, 'rgba(230,168,90,0.35)');
    // cidade e teatro com cúpula
    const blds = [[0, 40, 18], [18, 46, 14], [32, 36, 12], [44, 44, 20], [64, 30, 16], [116, 42, 18], [134, 48, 12], [176, 40, 16]];
    blds.forEach(([x, y, w], i) => {
      d.r(x, y, w, 60 - y, '#1a1216');
      for (let wy = y + 3; wy < 56; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if ((wx * wy + i) % 7 === 0) d.r(wx, wy, 2, 2, PAL.glowY);
    });
    d.r(84, 34, 30, 26, '#1a1216'); d.circle(99, 32, 9, '#2a4a3a');
    for (let k = 0; k < 4; k++) d.r(91 + k * 5, 26, 2, 2, '#c8a040');
    d.r(98, 18, 2, 6, '#1a1216');
    // vapor no cais
    const bx = 30 + Math.round(Math.sin(t * 0.3) * 2);
    d.r(bx, 70, 60, 8, '#140e0c'); d.r(bx + 10, 62, 34, 8, '#1e1612');
    d.r(bx + 20, 50, 5, 12, '#2a1d14');
    for (let k = 0; k < 5; k++) {
      const pr = (t * 0.4 + k / 5) % 1;
      d.circle(bx + 22 - pr * 30, 46 - pr * 18, Math.round(2 + pr * 5), `rgba(90,80,80,${(0.4 * (1 - pr)).toFixed(2)})`);
    }
    for (let x = bx + 14; x < bx + 42; x += 6) d.r(x, 64, 3, 2, PAL.glowY);
  };

  SCENES.rio = function (d, t) {
    sky(d, PAL.sky, 54);
    stars(d, t, 111, 50, 40);
    moon(d, 40, 16, 7);
    sea(d, t, 54, ['#081410', '#0b1a14', '#0e2018', '#12281e']);
    moonReflection(d, t, 40, 54);
    jungleLayer(d, 0, 50, '#07100b', 5, 10, 0, 56);
    jungleLayer(d, 0, 58, '#050c08', 9, 6, 0, 58);
    d.r(0, 56, W, 2, '#050c08');
    // barco a vapor subindo o rio
    const bob = Math.round(Math.sin(t * 1.3));
    const bx = 100 + ((t * 2) % 30) - 15;
    d.r(bx, 72 + bob, 50, 6, '#1e1612'); d.r(bx + 4, 78 + bob, 42, 2, '#140e0c');
    d.r(bx + 8, 64 + bob, 30, 8, '#2a1d14'); d.r(bx + 26, 52 + bob, 4, 12, '#1a1210');
    for (let x = bx + 10; x < bx + 36; x += 6) d.r(x, 66 + bob, 3, 3, PAL.glowY);
    d.r(bx + 44, 68 + bob, 2, 4, '#fff3b0');
    for (let k = 0; k < 5; k++) {
      const pr = (t * 0.5 + k / 5) % 1;
      d.circle(bx + 28 + pr * 24, 48 + bob - pr * 14, Math.round(2 + pr * 4), `rgba(110,115,110,${(0.4 * (1 - pr)).toFixed(2)})`);
    }
    // esteira do barco
    for (let i = 0; i < 6; i++) d.r(bx - 4 - i * 6, 79 + (i % 2), 5, 1, 'rgba(150,180,170,0.35)');
    // olhos amarelos na margem
    if (Math.sin(t * 0.5) > 0.4) { d.p(30, 60, '#ffd76a'); d.p(33, 60, '#ffd76a'); }
    fireflies(d, t, 10, 31, 40, 20);
  };

  SCENES.selva = function (d, t) {
    sky(d, ['#05080a', '#08100c', '#0b1610', '#0e1c14', '#112016'], 108);
    jungleLayer(d, t, 40, '#0b1a12', 11, 14, 0);
    jungleLayer(d, t, 56, '#081510', 21, 12, 0);
    // troncos e cipós
    [[20, 4], [70, 3], [130, 5], [170, 3]].forEach(([x, w], i) => {
      d.r(x, 0, w, H, '#060c08');
      for (let y = 10 + i * 7; y < 90; y += 23) d.r(x - 6, y, 6 + w + 6, 1, '#0c1a10');
    });
    for (let i = 0; i < 6; i++) {
      const x = 30 + i * 28;
      for (let y = 0; y < 30 + (i * 13) % 30; y++) d.p(x + Math.round(Math.sin(y * 0.3 + t * 0.8 + i) * 2), y, '#0e2216');
    }
    jungleLayer(d, t, 84, '#040a06', 31, 8, 0);
    // névoa no chão e luz roxa ao longe (o magnetômetro)
    const p = 0.5 + 0.5 * Math.sin(t * 1.2);
    d.circle(110, 70, 16, `rgba(160,120,255,${(0.04 + p * 0.05).toFixed(3)})`);
    d.r(108, 66, 4, 8, '#3a3a40'); d.p(109, 65, p > 0.5 ? '#c8a0ff' : '#5a4a7a');
    fog(d, t, 88, 0.12);
    fireflies(d, t, 16, 55, 20, 70);
  };

  SCENES.acampamento = function (d, t) {
    sky(d, PAL.sky, 60);
    stars(d, t, 121, 40, 45);
    jungleLayer(d, 0, 52, '#07100b', 41, 14);
    d.r(0, 64, W, 44, '#0c120c');
    // barracas de lona
    [[18, 40], [130, 46]].forEach(([x, w]) => {
      for (let i = 0; i < 20; i++) d.r(x + i * w / 40, 86 - i, w - i * w / 20, 1, i % 5 === 0 ? '#3a3a2c' : '#4a4a38');
      d.r(x + w / 2 - 3, 76, 6, 10, '#141410');
    });
    // fogueira
    const fx = 96, fy = 90;
    d.r(fx - 8, fy, 16, 2, '#3a2214'); d.r(fx - 6, fy - 1, 12, 1, '#2a1a10');
    for (let i = 0; i < 6; i++) {
      const h = 4 + Math.round((Math.sin(t * 11 + i * 2) + 1) * 3);
      d.r(fx - 5 + i * 2, fy - h, 2, h, i % 2 ? '#ffb040' : '#ff6a2a');
    }
    d.p(fx + Math.round(Math.sin(t * 5) * 3), fy - 12 - Math.round((t * 8) % 6), '#ffd76a');
    d.circle(fx, fy - 4, 30, 'rgba(255,140,60,0.06)');
    d.circle(fx, fy - 4, 16, 'rgba(255,140,60,0.06)');
    // pessoas sentadas e caixas com pedras negras
    [[78, 88], [112, 88]].forEach(([x, y]) => { d.r(x, y - 8, 5, 8, '#050605'); d.r(x + 1, y - 11, 3, 3, '#050605'); });
    d.r(150, 92, 12, 8, '#3a2a1e'); d.r(152, 90, 3, 2, '#050505'); d.r(156, 89, 3, 3, '#050505');
    if (Math.sin(t * 1.7) > 0.5) d.p(153, 90, '#7dffb0');
    fireflies(d, t, 8, 66, 30, 30);
  };

  SCENES.radio = function (d, t) {
    d.r(0, 0, W, H, '#16130f');
    for (let x = 0; x < W; x += 10) d.r(x, 0, 1, 80, '#1b1712');
    // janela com chuva tropical
    d.r(140, 12, 40, 30, '#0a1410');
    rain(d, t, 140, 12, 40, 30, '#3a6a5a', 16, 6);
    for (let x = 140; x < 180; x++) { const h = 4 + Math.round(Math.sin(x * 0.6) * 2 + Math.sin(x * 0.17) * 2); d.r(x, 42 - h, 1, h, '#06100a'); }
    d.r(138, 10, 44, 2, '#3a2a1e'); d.r(138, 42, 44, 3, '#3a2a1e'); d.r(159, 12, 2, 30, '#3a2a1e');
    // mesa e equipamento de rádio
    d.r(0, 72, 130, 6, '#3a2a1e'); d.r(0, 78, 130, 30, '#1e1610');
    d.r(16, 40, 70, 32, '#2a2a26'); d.r(18, 42, 66, 28, '#20201c');
    for (let i = 0; i < 5; i++) d.circle(28 + i * 12, 60, 3, '#4a4a40');
    d.r(24, 46, 30, 8, '#0a0a08');
    const sig = Math.round(Math.abs(Math.sin(t * 3)) * 26);
    d.r(26, 49, sig, 2, '#7dffb0');
    d.p(60, 47, Math.sin(t * 6) > 0 ? '#ff6a4a' : '#3a1a14');
    d.p(64, 47, '#7dffb0');
    d.r(90, 60, 10, 12, '#2a2a26'); d.circle(95, 58, 4, '#3a3a34');
    d.r(70, 20, 1, 20, '#4a4a40'); d.r(66, 18, 9, 2, '#4a4a40');
    // papéis e luz do lampião
    d.r(104, 68, 18, 4, '#d8cfae'); d.r(106, 67, 18, 4, '#e2d8b8');
    d.r(10, 62, 4, 10, '#6b5a2a'); d.r(10, 58, 4, 4, flicker(t, 8, -1.3) ? PAL.glowY : '#6a5420');
    d.circle(12, 60, 26, 'rgba(255,215,106,0.05)');
    // operador de costas com fones
    d.r(100, 44, 14, 28, '#0c0a08'); d.r(103, 36, 9, 9, '#0c0a08'); d.r(101, 37, 2, 6, '#3a3a34'); d.r(112, 37, 2, 6, '#3a3a34');
    // às 3h33 as luzes ficam verdes
    if (Math.sin(t * 0.25) > 0.85) d.r(0, 0, W, H, 'rgba(60,200,120,0.08)');
  };

  SCENES.ruinas = function (d, t) {
    sky(d, ['#06080a', '#0a0e10', '#0e1416', '#12181a', '#161c1c'], 108);
    jungleLayer(d, 0, 36, '#081410', 61, 10);
    // blocos ciclópicos de pedra negra, tortos
    const blocks = [[20, 40, 30, 50], [52, 30, 40, 60], [94, 44, 26, 46], [122, 26, 46, 64], [170, 48, 22, 42]];
    blocks.forEach(([x, y, w, h], i) => {
      for (let k = 0; k < h; k++) d.r(x + Math.round(k * (i % 2 ? 0.12 : -0.08)), y + k, w, 1, k % 9 === 0 ? '#121517' : '#1d2226');
      d.r(x, y, w, 1, '#3a4448');
      d.r(x, y + 1, 1, h - 1, '#2a3236');
    });
    // portal
    d.r(70, 46, 20, 44, '#040505');
    for (let k = 0; k < 8; k++) {
      const on = Math.sin(t * 1.5 + k * 0.8) > 0.3;
      d.r(66 + (k % 2) * 26, 50 + k * 5, 2, 2, on ? '#7dffb0' : '#1e3a2a');
    }
    // glifos que acendem na pedra grande
    const glyphs = [[130, 40], [140, 46], [150, 40], [134, 56], [148, 60], [158, 52]];
    glyphs.forEach(([x, y], i) => {
      const c = Math.sin(t * 2 - i * 0.7) > 0.4 ? '#7dffb0' : '#1e3a2a';
      d.r(x, y, 4, 1, c); d.r(x + 1, y + 1, 1, 3, c); d.r(x + 3, y + 2, 1, 2, c);
    });
    d.r(0, 90, W, 18, '#090b0a');
    fog(d, t, 84, 0.12);
    fireflies(d, t, 6, 91, 30, 40);
  };

  SCENES.ruinas_ritual = function (d, t) {
    sky(d, ['#0a0306', '#140509', '#1c0a0c', '#16120e', '#0e1a12'], 70);
    eye(d, t, 96, 22, 9);
    jungleLayer(d, 0, 54, '#0a0a08', 71, 10);
    d.r(0, 60, W, 48, '#0b0c0a');
    // o poço e o círculo de pedras quentes
    d.r(76, 76, 40, 8, '#020202');
    for (let i = 0; i < 30; i++) {
      const w = 36 - i;
      d.r(96 - w / 2, 76 - i * 1.3, w, 1, `rgba(125,255,176,${(0.1 * (1 - i / 30) * (0.7 + 0.3 * Math.sin(t * 2))).toFixed(3)})`);
    }
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const x = 96 + Math.round(Math.cos(ang) * 34), y = 82 + Math.round(Math.sin(ang) * 10);
      d.r(x - 2, y - 2, 4, 3, '#1a0f0c');
      d.p(x, y - 2, Math.sin(t * 3 + a) > 0 ? '#ff6a2a' : '#7a2a14');
    }
    tentacle(d, t, 88, 80, 34, 9, '#180f1c', 0, 5);
    tentacle(d, t, 106, 80, 30, 8, '#1a1222', 2.2, 4);
    // Madalena na beira, de braços abertos, e duas tochas
    d.r(60, 64, 5, 16, '#020203'); d.r(61, 61, 3, 3, '#020203');
    const arm = Math.round(Math.sin(t * 2));
    d.r(54, 66 + arm, 6, 1, '#020203'); d.r(65, 66 - arm, 6, 1, '#020203');
    [[40, 70], [148, 70]].forEach(([x, y]) => {
      d.r(x, y, 1, 14, '#3a2a1e');
      const h = 3 + Math.round((Math.sin(t * 12 + x) + 1) * 1.5);
      d.r(x - 1, y - h, 3, h, '#ff8a3a');
      d.circle(x, y - 2, 10, 'rgba(255,140,60,0.06)');
    });
  };

  SCENES.fim = function (d, t) {
    sky(d, ['#0a0f18', '#141c2c', '#2a2c3c', '#4a3c42', '#7a5a4a'], 64);
    stars(d, t, 81, 20, 30);
    sea(d, t, 64);
    lighthouse(d, t, 40, 72, true);
    // amanhecer
    d.circle(150, 66, 12, '#e6a85a');
    d.r(130, 64, 40, 8, '#0d2430');
  };

  // ---------------- controle de animação ----------------
  const running = new Map();
  window.Scene = {
    play(canvas, name) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const d = make(ctx);
      const draw = SCENES[name] || SCENES.titulo;
      const token = {};
      running.set(canvas, token);
      const start = performance.now();
      let last = 0;
      function frame(now) {
        if (running.get(canvas) !== token) return;
        if (now - last > 110) { // ~9 fps: animação "de cartucho"
          last = now;
          ctx.clearRect(0, 0, W, H);
          draw(d, (now - start) / 1000);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    },
    stop(canvas) { running.delete(canvas); },
  };
})();
