// Cria (ou recria do zero) os bancos dos casos.
//   npm run setup        -> recria todos
//   npm run setup -- 2   -> recria só o caso 2
// (O app instalado faz isso sozinho: cria o que falta e atualiza o que mudou.)
const { ensureDatabases } = require('../server/databases');
const { probe, config } = require('../server/sql');

(async () => {
  const p = await probe();
  if (!p.ok) {
    console.error(`Não consegui conectar em "${config.server}": ${p.error}`);
    console.error('Use $env:SQL_SERVER para indicar outra instância, ex.: (localdb)\\MSSQLLocalDB');
    process.exit(1);
  }
  console.log(`SQL Server ${p.major} (${p.edition}) em "${p.server}"`);
  const only = process.argv[2] ? +process.argv[2] : null;
  try {
    await ensureDatabases({
      force: true, only,
      onProgress: ({ caso, banco, etapa }) => { if (etapa !== 'conferindo') console.log(`> Caso ${caso} (${banco}): ${etapa}`); },
    });
    console.log('Bancos prontos.');
  } catch (e) {
    console.error('ERRO: ' + e.message);
    process.exit(1);
  }
})();
