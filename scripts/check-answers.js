// Confere todos os capítulos: roda a solução oficial no banco do caso (como 'detetive')
// e verifica se a resposta esperada aparece no resultado.   npm run check
const cases = require('../server/cases');
const { runQuery } = require('../server/sql');
const { normalize, checkAnswer } = require('../server/answers');

(async () => {
  let falhas = 0;
  for (const c of cases) {
    console.log(`\nCaso ${c.id}: ${c.titulo} (${c.banco})`);
    for (const ch of c.capitulos) {
      const r = await runQuery(ch.solucao, c.banco);
      const cells = (r.results || []).flatMap((s) => s.rows.flat());
      // datas no formato AAAA-MM-DD também contam como a resposta numérica
      // ...e quando a resposta é "quantos", vale o número de linhas devolvidas
      const rowCount = String(r.results?.[0]?.rows.length ?? -1);
      const found = r.ok && (cells.some((v) => checkAnswer(ch, v) || ch.respostas.some((x) => normalize(x) === normalize(v))) || checkAnswer(ch, rowCount));
      const label = `  ${String(ch.id).padStart(2)}. ${ch.titulo.padEnd(32)} ${ch.respostas[0]}`;
      if (found) console.log(`${label}  ✓`);
      else { falhas++; console.log(`${label}  ✗  ${r.errors?.map((e) => e.text).join(' | ') || 'resposta não encontrada no resultado'}`); }
    }
  }
  console.log(falhas ? `\n${falhas} capítulo(s) com problema.` : '\nTodos os capítulos conferem.');
  process.exit(falhas ? 1 : 0);
})();
