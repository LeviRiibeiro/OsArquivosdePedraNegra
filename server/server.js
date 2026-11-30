const http = require('http');
const fs = require('fs');
const path = require('path');
const { runQuery } = require('./sql');
const cases = require('./cases');
const { checkAnswer } = require('./answers');

const PORT = +process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
};

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 100000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const findCase = (id) => cases.find((c) => c.id === +id);

// o que o navegador pode ver (sem respostas, soluções e epílogos)
const publicCases = cases.map(({ capitulos, ...meta }) => ({
  ...meta,
  capitulos: capitulos.map(({ respostas, solucao, epilogo, ...rest }) => rest),
}));

const schemaCache = {};
async function getSchema(c) {
  if (schemaCache[c.id]) return schemaCache[c.id];
  const r = await runQuery(
    `SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS ORDER BY TABLE_NAME, ORDINAL_POSITION;`,
    c.banco
  );
  if (!r.ok) throw new Error(r.errors.map((e) => e.text).join('\n'));
  const tables = {};
  for (const [t, col, type, nul] of r.results[0].rows) {
    (tables[t] ||= []).push({ name: col, type, nullable: nul === 'YES' });
  }
  schemaCache[c.id] = Object.entries(tables).map(([name, columns]) => ({ name, columns }));
  return schemaCache[c.id];
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/cases') return send(res, 200, publicCases);

    if (req.method === 'GET' && url.pathname === '/api/schema') {
      const c = findCase(url.searchParams.get('case'));
      if (!c) return send(res, 404, { errors: [{ text: 'Caso não encontrado.' }] });
      return send(res, 200, await getSchema(c));
    }

    if (req.method === 'POST' && url.pathname === '/api/query') {
      const { sql, case: caseId } = await readBody(req);
      const c = findCase(caseId);
      if (!c) return send(res, 404, { ok: false, errors: [{ text: 'Caso não encontrado.' }] });
      if (!sql || !String(sql).trim()) return send(res, 400, { ok: false, errors: [{ text: 'Escreva uma consulta primeiro.' }] });
      if (String(sql).length > 8000) return send(res, 400, { ok: false, errors: [{ text: 'Consulta longa demais.' }] });
      return send(res, 200, await runQuery(String(sql), c.banco));
    }

    if (req.method === 'POST' && url.pathname === '/api/answer') {
      const { case: caseId, chapter, answer } = await readBody(req);
      const c = findCase(caseId);
      const ch = c && c.capitulos.find((x) => x.id === chapter);
      if (!ch) return send(res, 404, { correct: false });
      const correct = checkAnswer(ch, answer);
      return send(res, 200, correct ? { correct, solucao: ch.solucao, epilogo: ch.epilogo } : { correct });
    }

    // arquivos estáticos
    const file = path.normalize(path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('não encontrado'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  } catch (e) {
    send(res, 500, { ok: false, errors: [{ text: String(e.message || e) }] });
  }
});

// Usado pelo app instalado (Electron): sobe numa porta livre e devolve qual foi.
function start(port = 0) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server.address().port));
  });
}

module.exports = { start };

// `npm start` (modo desenvolvimento, no navegador)
if (require.main === module) {
  start(PORT).then((p) => console.log(`\n  Os Arquivos de Pedra Negra  ->  http://localhost:${p}\n`));
}
