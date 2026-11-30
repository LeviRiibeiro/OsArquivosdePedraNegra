// Gera build/icon.png (256x256) em pixel art: o olho de Pedra Negra sobre o mar.
// Desenha numa grade de 32x32 e amplia 8x. PNG montado à mão com zlib (sem dependências).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const N = 32, SCALE = 8, SIZE = N * SCALE;
const grid = Array.from({ length: N }, () => Array(N).fill(null));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) grid[y][x] = hex(c); };

// fundo: quadrado de cantos arredondados, céu escuro em faixas e mar
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const corner = (x < 2 && y < 2) || (x > 29 && y < 2) || (x < 2 && y > 29) || (x > 29 && y > 29);
  const edge = (x === 0 || y === 0 || x === 31 || y === 31) && !corner;
  if ((x === 0 && y === 1) || (x === 1 && y === 0) || (x === 30 && y === 0) || (x === 31 && y === 1) ||
      (x === 0 && y === 30) || (x === 1 && y === 31) || (x === 30 && y === 31) || (x === 31 && y === 30)) continue;
  if (corner && !((x === 1 && y === 1) || (x === 30 && y === 1) || (x === 1 && y === 30) || (x === 30 && y === 30))) continue;
  if (edge || (x === 1 && y === 1) || (x === 30 && y === 1) || (x === 1 && y === 30) || (x === 30 && y === 30)) { set(x, y, '#4a6b66'); continue; }
  if (y < 21) set(x, y, ['#06080d', '#0a0f19', '#0e1626', '#121d31'][Math.min(3, Math.floor(y / 5))]);
  else set(x, y, (y + x) % 5 === 0 && y % 2 === 0 ? '#5e8d93' : y < 25 ? '#11303d' : '#0d2430');
}
// estrelas
[[5, 4], [25, 3], [9, 9], [27, 12], [3, 14], [20, 6]].forEach(([x, y]) => set(x, y, '#9aa6c0'));
// olho
const cx = 16, cy = 12;
for (let y = -6; y <= 6; y++) {
  const w = Math.floor(11 * Math.sqrt(1 - (y / 6) ** 2));
  for (let x = -w; x <= w; x++) set(cx + x, cy + y, '#d9d29a');
}
for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) set(cx + x, cy + y, '#3d9c5c');
for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 9) set(cx + x, cy + y, '#62d184');
for (let y = -4; y <= 4; y++) { set(cx, cy + y, '#050505'); set(cx - 1, cy + y, '#050505'); }
set(cx + 2, cy - 2, '#e8ffe8');
// tentáculos saindo do mar
[[7, 0.0], [24, 2.0]].forEach(([bx, ph]) => {
  for (let i = 0; i < 9; i++) {
    const x = Math.round(bx + Math.sin(i * 0.6 + ph) * 2), y = 30 - i;
    set(x, y, '#2a1d38'); if (i < 6) set(x + 1, y, '#2a1d38');
    if (i % 3 === 1) set(x + 1, y, '#6e5a7d');
  }
});

// ---- PNG ----
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0;
  for (let x = 0; x < SIZE; x++) {
    const c = grid[Math.floor(y / SCALE)][Math.floor(x / SCALE)] || [0, 0, 0, 0];
    c.forEach((v, i) => (raw[y * (SIZE * 4 + 1) + 1 + x * 4 + i] = v));
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
]);
const out = path.join(__dirname, '..', 'build', 'icon.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log('ícone gerado em', out);
