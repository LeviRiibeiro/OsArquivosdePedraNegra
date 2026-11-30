// Executa consultas no SQL Server usando o sqlcmd (autenticação do Windows).
// Toda consulta do jogador roda como o usuário 'detetive', que só pode ler.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const SERVER = process.env.SQL_SERVER || '.';
const SEP = '\u001F';            // separador de colunas improvável de aparecer nos dados
const MAX_ROWS = 500;
const MAX_OUTPUT = 4 * 1024 * 1024;
const TIMEOUT_MS = 15000;

// A saída vai para um arquivo Unicode (-u -o): pelo stdout o sqlcmd troca a
// codificação conforme o console (CP850 sem console visível), e os acentos quebram.
function runSqlcmd(args, inputFile) {
  const outFile = inputFile + '.out';
  return new Promise((resolve) => {
    const child = spawn('sqlcmd', [...args, '-u', '-o', outFile, '-i', inputFile], { windowsHide: true });
    let err = '', killed = null;
    const timer = setTimeout(() => { killed = 'timeout'; child.kill(); }, TIMEOUT_MS);
    const watch = setInterval(() => {
      fs.stat(outFile, (e, st) => { if (!e && st.size > MAX_OUTPUT * 2) { killed = 'output'; child.kill(); } });
    }, 300);
    const finish = (extra) => {
      clearTimeout(timer); clearInterval(watch);
      let out = '';
      try { out = fs.readFileSync(outFile).toString('utf16le').replace(/^﻿/, ''); } catch {}
      fs.unlink(outFile, () => {});
      resolve({ out, err, killed, ...extra });
    };
    child.stderr.on('data', (d) => { err += d.toString('latin1'); });
    child.on('error', (e) => { err = String(e.message); finish({ spawnError: true }); });
    child.on('close', () => finish());
  });
}

const isDashLine = (line) => line.length > 0 && line.split(SEP).every((p) => /^-+$/.test(p));

// "Mensagem 207, Nível 16, Estado 1, Servidor X, Linha 1" seguido do texto na linha de baixo
const ERROR_HEADER = /^(?:Mensagem|Msg) (\d+), N\S+ (\d+),.*?(?:Linha|Line) (\d+)\s*$/;

function parseOutput(stdout) {
  const lines = stdout.replace(/\r/g, '').split('\n');
  const sets = [];
  const errors = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const em = line.match(ERROR_HEADER);
    if (em) {
      errors.push({ code: +em[1], line: +em[3], text: (lines[i + 1] || '').trim() });
      i++;
      cur = null;
      continue;
    }
    if (i + 1 < lines.length && isDashLine(lines[i + 1])) {
      cur = { columns: line.split(SEP), rows: [], truncated: false };
      sets.push(cur);
      i++;
      continue;
    }
    if (!cur || line === '') continue;
    if (cur.rows.length >= MAX_ROWS) { cur.truncated = true; continue; }
    cur.rows.push(line.split(SEP));
  }
  return { sets, errors };
}

async function runQuery(userSql, database) {
  const file = path.join(os.tmpdir(), `pedranegra-${crypto.randomUUID()}.sql`);
  // 1º lote: entra como 'detetive' sem volta. 2º lote: a consulta do jogador (linhas de erro batem com o editor).
  const script = `SET NOCOUNT ON;\nEXECUTE AS USER = 'detetive' WITH NO REVERT;\nGO\n${userSql}\n`;
  fs.writeFileSync(file, script, 'utf8');
  try {
    const started = Date.now();
    const r = await runSqlcmd(
      ['-S', SERVER, '-E', '-C', '-d', database, '-f', '65001', '-W', '-X', '-x',
       '-s', SEP, '-t', '10', '-l', '5'],
      file
    );
    const ms = Date.now() - started;
    if (r.spawnError) return { ok: false, errors: [{ code: 0, line: 0, text: 'Não consegui executar o sqlcmd: ' + r.err }], ms };
    if (r.killed === 'timeout') return { ok: false, errors: [{ code: 0, line: 0, text: 'A consulta demorou demais e foi interrompida (limite de 15s).' }], ms };
    if (r.killed === 'output') return { ok: false, errors: [{ code: 0, line: 0, text: 'A consulta devolveu dados demais. Tente filtrar ou usar TOP.' }], ms };
    const { sets, errors } = parseOutput(r.out);
    // falha de conexão etc. chega pelo stderr, sem os cabeçalhos de erro do SQL
    if (!sets.length && !errors.length && r.err.trim()) {
      errors.push({ code: 0, line: 0, text: 'Falha ao falar com o SQL Server: ' + r.err.trim() });
    }
    return { ok: errors.length === 0, results: sets, errors, ms };
  } finally {
    fs.unlink(file, () => {});
  }
}

module.exports = { runQuery };
