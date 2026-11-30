// Garante que o banco de cada caso existe e está na versão certa.
// Cada banco guarda o hash do script que o criou (propriedade estendida 'PedraNegraHash').
// Se o script mudar numa versão nova do jogo, só aquele banco é recriado.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cases = require('./cases');
const { runScript } = require('./sql');

const DB_DIR = path.join(__dirname, '..', 'database');

function scriptFor(c) {
  const file = path.join(DB_DIR, `caso${c.id}.sql`);
  const sql = fs.readFileSync(file, 'utf8');   // fs lê de dentro do .asar no app empacotado
  const hash = crypto.createHash('sha1').update(sql).digest('hex').slice(0, 16);
  return { sql, hash };
}

async function installedHash(c) {
  const r = await runScript(
    `SET NOCOUNT ON;
     IF DB_ID(N'${c.banco}') IS NULL SELECT N'(nenhum)'
     ELSE SELECT CAST(value AS NVARCHAR(64)) FROM [${c.banco}].sys.extended_properties WHERE class = 0 AND name = N'PedraNegraHash';`,
    { abortOnError: false }
  );
  if (!r.ok) throw new Error(r.errors[0]?.text || 'falha ao consultar o servidor');
  return r.results[0]?.rows[0]?.[0] ?? null;
}

async function installCase(c) {
  const { sql, hash } = scriptFor(c);
  const marker = `\nGO\nUSE [${c.banco}];\nEXEC sys.sp_addextendedproperty @name = N'PedraNegraHash', @value = N'${hash}';\nGO\n`;
  const r = await runScript(sql + marker);
  if (!r.ok) throw new Error(`Caso ${c.id}: ${r.errors.map((e) => e.text).join(' | ')}`);
}

// onProgress({ caso, titulo, etapa: 'conferindo' | 'criando' | 'pronto', indice, total })
async function ensureDatabases({ force = false, only = null, onProgress = () => {} } = {}) {
  const list = cases.filter((c) => !only || c.id === only);
  const created = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const info = { caso: c.id, titulo: c.titulo, banco: c.banco, indice: i + 1, total: list.length };
    onProgress({ ...info, etapa: 'conferindo' });
    const want = scriptFor(c).hash;
    const have = force ? null : await installedHash(c);
    if (have !== want) {
      onProgress({ ...info, etapa: 'criando' });
      await installCase(c);
      created.push(c.banco);
    }
    onProgress({ ...info, etapa: 'pronto' });
  }
  return created;
}

module.exports = { ensureDatabases };
