// Compara a resposta do jogador com as aceitas, tolerando acentos, maiúsculas,
// títulos ("Dr.", "Padre"), formatos de data e unidades ("45 km").
function normalize(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(dr|dra|doutor|capitao|cap|padre|pe|dona|sr|sra|seu|o|a)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function checkAnswer(chapter, answer) {
  const a = normalize(answer);
  const digits = String(answer || '').replace(/\D/g, '');
  const leadingNumber = (a.match(/^(\d+)\b/) || [])[1];
  return chapter.respostas.some((r) =>
    normalize(r) === a ||
    (/^\d{6,}$/.test(r) && r === digits) ||                                       // datas: 1929-09-01, 01/09/1929
    (/^\d{1,5}$/.test(r) && r === leadingNumber && a.replace(/^\d+\s*/, '').length <= 12) // "45 km", "150 minutos", "45 quilometros"
  );
}

module.exports = { normalize, checkAnswer };
