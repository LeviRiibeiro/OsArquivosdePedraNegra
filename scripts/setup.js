// Cria (ou recria do zero) os bancos de todos os casos.
//   npm run setup        -> todos
//   npm run setup -- 2   -> só o caso 2
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const server = process.env.SQL_SERVER || '.';
const dir = path.join(__dirname, '..', 'database');
const only = process.argv[2];
const files = fs.readdirSync(dir)
  .filter((f) => /^caso\d+\.sql$/.test(f))
  .filter((f) => !only || f === `caso${only}.sql`)
  .sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));

if (!files.length) { console.error('Nenhum arquivo de caso encontrado.'); process.exit(1); }

for (const f of files) {
  process.stdout.write(`> ${f} ... `);
  const r = spawnSync('sqlcmd', ['-S', server, '-E', '-C', '-b', '-f', '65001', '-i', path.join(dir, f)], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.log('ERRO');
    console.error(r.stdout, r.stderr);
    process.exit(1);
  }
  console.log('ok');
}
console.log('Bancos prontos.');
