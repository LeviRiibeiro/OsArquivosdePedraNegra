// Fala com o SQL Server usando o sqlcmd (autenticação do Windows).
// Toda consulta do JOGADOR roda como o usuário 'detetive', que só pode ler.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const SEP = '\u001F';            // separador de colunas improvável de aparecer nos dados
const MAX_ROWS = 500;
const MAX_OUTPUT = 4 * 1024 * 1024;

// ---------------- configuração ----------------
const config = {
  server: process.env.SQL_SERVER || '.',   // '.', '.\\SQLEXPRESS', '(localdb)\\MSSQLLocalDB'...
  sqlcmd: process.env.SQLCMD_PATH || null,  // null = procurar automaticamente
};
function configure(opts) { Object.assign(config, opts); }

// Lugares onde o sqlcmd costuma ser instalado (ODBC 18/17 e o sqlcmd novo em Go)
function findSqlcmd() {
  if (config.sqlcmd && fs.existsSync(config.sqlcmd)) return config.sqlcmd;
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const candidates = [
    path.join(pf, 'Microsoft SQL Server', 'Client SDK', 'ODBC', '180', 'Tools', 'Binn', 'SQLCMD.EXE'),
    path.join(pf, 'Microsoft SQL Server', 'Client SDK', 'ODBC', '170', 'Tools', 'Binn', 'SQLCMD.EXE'),
    path.join(pf, 'Microsoft SQL Server', 'Client SDK', 'ODBC', '130', 'Tools', 'Binn', 'SQLCMD.EXE'),
    path.join(pf86, 'Microsoft SQL Server', 'Client SDK', 'ODBC', '170', 'Tools', 'Binn', 'SQLCMD.EXE'),
    path.join(pf, 'SqlCmd', 'sqlcmd.exe'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return (config.sqlcmd = c);
  const where = spawnSync('where', ['sqlcmd'], { encoding: 'utf8', windowsHide: true });
  const found = (where.stdout || '').split(/\r?\n/).find((l) => l.trim());
  if (found) return (config.sqlcmd = found.trim());
  return null;
}

// ---------------- execução ----------------
// A saída vai para um arquivo Unicode (-u -o): pelo stdout o sqlcmd troca a
// codificação conforme o console (CP850 sem console visível), e os acentos quebram.
function runSqlcmd(args, inputFile, timeoutMs) {
  const outFile = inputFile + '.out';
  const exe = findSqlcmd();
  return new Promise((resolve) => {
    if (!exe) return resolve({ out: '', err: 'sqlcmd não encontrado', spawnError: true, notFound: true });
    const child = spawn(exe, [...args, '-u', '-o', outFile, '-i', inputFile], { windowsHide: true });
    let err = '', killed = null;
    const timer = setTimeout(() => { killed = 'timeout'; child.kill(); }, timeoutMs);
    const watch = setInterval(() => {
      fs.stat(outFile, (e, st) => { if (!e && st.size > MAX_OUTPUT * 2) { killed = 'output'; child.kill(); } });
    }, 300);
    const finish = (extra) => {
      clearTimeout(timer); clearInterval(watch);
      let out = '';
      try { out = fs.readFileSync(outFile).toString('utf16le').replace(/^\uFEFF/, ''); } catch {}
      fs.unlink(outFile, () => {});
      resolve({ out, err, killed, ...extra });
    };
    child.stderr.on('data', (d) => { err += d.toString('latin1'); });
    child.on('error', (e) => { err = String(e.message); finish({ spawnError: true }); });
    child.on('close', (code) => finish({ code }));
  });
}

const isDashLine = (line) => line.length > 0 && line.split(SEP).every((p) => /^-+$/.test(p));

// "Mensagem 207, Nível 16, Estado 1, Servidor X, Linha 1" (pt) ou "Msg 207, Level 16, State 1, Server X, Line 1" (en)
const ERROR_HEADER = /^(?:Mensagem|Msg) (\d+), (?:N\S+|Level) (\d+),.*?(?:Linha|Line) (\d+)\s*$/;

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

async function execute(script, { database = 'master', timeoutMs = 15000, queryTimeout = 10, abortOnError = false } = {}) {
  const file = path.join(os.tmpdir(), `pedranegra-${crypto.randomUUID()}.sql`);
  fs.writeFileSync(file, script, 'utf8');
  try {
    const started = Date.now();
    const args = ['-S', config.server, '-E', '-C', '-d', database, '-f', '65001', '-W', '-X', '-x',
      '-s', SEP, '-t', String(queryTimeout), '-l', '8'];
    if (abortOnError) args.push('-b');
    const r = await runSqlcmd(args, file, timeoutMs);
    const ms = Date.now() - started;
    if (r.notFound) return { ok: false, notFound: true, errors: [{ code: 0, line: 0, text: 'O sqlcmd não foi encontrado nesta máquina.' }], ms };
    if (r.spawnError) return { ok: false, errors: [{ code: 0, line: 0, text: 'Não consegui executar o sqlcmd: ' + r.err }], ms };
    if (r.killed === 'timeout') return { ok: false, errors: [{ code: 0, line: 0, text: `A consulta demorou demais e foi interrompida (limite de ${Math.round(timeoutMs / 1000)}s).` }], ms };
    if (r.killed === 'output') return { ok: false, errors: [{ code: 0, line: 0, text: 'A consulta devolveu dados demais. Tente filtrar ou usar TOP.' }], ms };
    const { sets, errors } = parseOutput(r.out);
    // falha de conexão etc. chega pelo stderr, sem os cabeçalhos de erro do SQL
    if (!errors.length && (r.err.trim() || (abortOnError && r.code))) {
      errors.push({ code: 0, line: 0, text: 'Falha ao falar com o SQL Server: ' + (r.err.trim() || r.out.trim().split('\n').pop()) });
    }
    return { ok: errors.length === 0, results: sets, errors, ms };
  } finally {
    fs.unlink(file, () => {});
  }
}

// Consulta do jogador: 1º lote entra como 'detetive' sem volta; 2º lote é a consulta
// (assim as linhas dos erros batem com as do editor).
function runQuery(userSql, database) {
  return execute(`SET NOCOUNT ON;\nEXECUTE AS USER = 'detetive' WITH NO REVERT;\nGO\n${userSql}\n`, { database });
}

// Script administrativo (criação dos bancos), com o login do próprio usuário do Windows.
function runScript(script, opts = {}) {
  return execute(script, { timeoutMs: 120000, queryTimeout: 0, abortOnError: true, ...opts });
}

// O servidor responde? Devolve a versão do motor (ex.: 17 = SQL Server 2025) ou null.
async function probe(server) {
  const old = config.server;
  if (server) config.server = server;
  const r = await execute("SET NOCOUNT ON; SELECT CAST(SERVERPROPERTY('ProductMajorVersion') AS INT), CAST(SERVERPROPERTY('Edition') AS NVARCHAR(100)), IS_SRVROLEMEMBER('sysadmin');", { timeoutMs: 15000 });
  if (!r.ok) { config.server = old; return { ok: false, error: r.errors[0]?.text, notFound: r.notFound }; }
  const [major, edition, sa] = r.results[0].rows[0];
  return { ok: true, server: config.server, major: +major, edition, sysadmin: sa === '1' };
}

module.exports = { runQuery, runScript, probe, configure, findSqlcmd, config };
