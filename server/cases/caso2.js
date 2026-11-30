// CASO 2: intermediário. Banco ValeCinzento.
const capitulos = [
  {
    id: 1,
    titulo: 'A Ala Leste',
    cena: 'corredor',
    historia: [
      'Barbacena, Minas Gerais. 16 de outubro de 1929. O Sanatório Vale Cinzento cheira a éter e a mofo.',
      'A Dra. Helena Wendt, diretora, te entrega a chave do arquivo: "Os pacientes da Ala Leste estão piorando, e eu não sei por quê. Na noite passada uma delas sumiu."',
      'Antes de qualquer coisa, descubra quem cuida dessa ala. As prescrições contam quem assina o tratamento.',
    ],
    conceito: {
      titulo: 'JOIN em cadeia e DISTINCT',
      texto:
        'Às vezes a informação está espalhada em <b>várias tabelas</b>, e você precisa ir pulando de uma para outra: prescrição → paciente → quarto, e prescrição → funcionário. Cada <b>JOIN</b> é um passo dessa ponte.<br><b>DISTINCT</b> remove linhas repetidas do resultado: se o mesmo nome aparece 20 vezes, ele volta uma vez só.',
      exemplo:
        "-- Em quais alas há pacientes de Pedra Negra?\nSELECT DISTINCT q.Ala\nFROM Pacientes p\nJOIN Quartos q ON q.Id = p.QuartoId\nWHERE p.CidadeOrigem LIKE '%Pedra Negra%';",
    },
    pergunta: 'Qual médico assina as prescrições dos pacientes da Ala Leste?',
    dica: 'Prescricoes → Pacientes (PacienteId) → Quartos (QuartoId), e Prescricoes → Funcionarios (MedicoId). Filtre Ala = \'Leste\' e use DISTINCT no nome do médico.',
    respostas: ['Otto Brand', 'Brand', 'Otto'],
    solucao:
      "SELECT DISTINCT f.Nome AS Medico\nFROM Prescricoes p\nJOIN Pacientes    pa ON pa.Id = p.PacienteId\nJOIN Quartos      q  ON q.Id  = pa.QuartoId\nJOIN Funcionarios f  ON f.Id  = p.MedicoId\nWHERE q.Ala = 'Leste';",
    epilogo:
      'Dr. Otto Brand, admitido em 1927. Todo paciente da Ala Leste passa pelas mãos dele. Nos nomes da ala você reconhece gente de Pedra Negra: Lúcia Quaresma, Heitor Lacerda, Clara Moniz... e Elias Marangoni, o homem que te escreveu.',
  },
  {
    id: 2,
    titulo: 'A Cidade nos Sonhos',
    cena: 'quarto',
    historia: [
      'Elias está magro e pálido, mas te reconhece na hora. "Você veio. Leia os sonhos. A terapeuta anota tudo o que contamos de manhã."',
      '"No começo eram sonhos comuns. Depois veio a cidade. Agora quase ninguém sonha com outra coisa." Descubra quando a cidade tomou conta.',
    ],
    conceito: {
      titulo: 'CASE WHEN e agregação condicional',
      texto:
        '<b>CASE WHEN condição THEN valor ELSE outro END</b> é o "se/senão" do SQL: ele cria um valor diferente para cada linha.<br>O truque clássico é colocar o CASE dentro de uma agregação: <code>SUM(CASE WHEN ... THEN 1 ELSE 0 END)</code> conta só as linhas que atendem à condição. Assim você conta várias coisas diferentes no <i>mesmo</i> GROUP BY.<br><b>MONTH(data)</b> extrai o mês.',
      exemplo:
        "SELECT Ala,\n       COUNT(*) AS Quartos,\n       SUM(CASE WHEN Andar = 1 THEN 1 ELSE 0 END) AS NoTerreo\nFROM Quartos\nGROUP BY Ala;",
    },
    pergunta: "Considere 'sonho da cidade' todo relato que contém a palavra 'cidade'. Em que mês, pela primeira vez, esses sonhos foram MAIS DA METADE dos sonhos registrados no mês?",
    dica: "Agrupe Sonhos por MONTH(DataRelato). Em cada mês calcule COUNT(*) e SUM(CASE WHEN Relato LIKE '%cidade%' THEN 1 ELSE 0 END). Compare os dois.",
    respostas: ['agosto', '8', '08', 'agosto de 1929', '1929 08', 'ago'],
    solucao:
      "SELECT MONTH(DataRelato) AS Mes,\n       COUNT(*) AS Total,\n       SUM(CASE WHEN Relato LIKE '%cidade%' THEN 1 ELSE 0 END) AS DaCidade\nFROM Sonhos\nGROUP BY MONTH(DataRelato)\nORDER BY Mes;",
    epilogo:
      'Agosto. Em julho ainda eram 3 de 7; em agosto, 5 de 7. Em outubro, todos. Você confere as datas: as prescrições de um remédio novo, a "Tintura de Sargaço", começaram em 28 de julho.',
  },
  {
    id: 3,
    titulo: 'A Carta Retida',
    cena: 'quarto',
    historia: [
      'Dorotéia Gusmão, a paciente que sumiu, escrevia toda semana para o irmão. A direção reteve a última carta, e a censura transcreveu as linhas fora de ordem.',
      'Elias sussurra: "Ela me disse que ia esconder um nome na carta, na primeira letra de cada linha. Para o caso de lerem."',
    ],
    conceito: {
      titulo: 'Funções de texto e STRING_AGG',
      texto:
        '<b>LEFT(texto, n)</b> pega os n primeiros caracteres. Também existem <b>RIGHT</b>, <b>SUBSTRING(texto, inicio, tamanho)</b>, <b>LEN</b>, <b>UPPER</b>, <b>CHARINDEX</b>...<br><b>STRING_AGG(expressão, separador)</b> é uma agregação que <i>junta</i> textos de várias linhas num só. Para garantir a ordem da junção, use <b>WITHIN GROUP (ORDER BY ...)</b>. Sem isso, a ordem não é garantida!',
      exemplo:
        "-- todas as alas numa linha só, em ordem alfabética\nSELECT STRING_AGG(Ala, ', ') WITHIN GROUP (ORDER BY Ala)\nFROM (SELECT DISTINCT Ala FROM Quartos) a;",
    },
    pergunta: 'Na ÚLTIMA carta escrita por Dorotéia Gusmão, que nome as primeiras letras das linhas formam, na ordem certa?',
    dica: 'Ache o Id da carta mais recente de Dorotéia (Cartas + Pacientes, ORDER BY DataEnvio DESC). Depois, em CartaLinhas: STRING_AGG(LEFT(Texto, 1), \'\') WITHIN GROUP (ORDER BY Linha).',
    respostas: ['Madalena'],
    solucao:
      "SELECT STRING_AGG(LEFT(l.Texto, 1), '') WITHIN GROUP (ORDER BY l.Linha) AS Acrostico\nFROM CartaLinhas l\nWHERE l.CartaId = (\n    SELECT TOP 1 c.Id\n    FROM Cartas c\n    JOIN Pacientes p ON p.Id = c.PacienteId\n    WHERE p.Nome = 'Dorotéia Gusmão'\n    ORDER BY c.DataEnvio DESC\n);",
    epilogo:
      'M-A-D-A-L-E-N-A. E a sexta linha diz: "Escondo esta carta da irmã Celina, que lê tudo." Madalena Coutinho, a peixeira de Pedra Negra que recusou a vacina em 1927. Ela fugiu antes do ritual. Será que veio parar aqui?',
  },
  {
    id: 4,
    titulo: 'A Circular da Polícia',
    cena: 'sanatorio',
    historia: [
      'Na gaveta da diretora há uma circular da polícia da Bahia com os procurados da seita do Recife Negro. Nenhum nome bate com os funcionários do sanatório.',
      'Nomes se trocam. Datas de nascimento, quase nunca.',
    ],
    conceito: {
      titulo: 'JOIN por colunas que não são chave',
      texto:
        'O <b>ON</b> de um JOIN aceita <i>qualquer</i> condição, não só "chave estrangeira = chave primária". Dá para juntar tabelas sem relação formal, comparando colunas com o mesmo significado: datas, documentos, cidades... E dá para combinar várias condições com <b>AND</b>.<br>Cuidado: ao juntar por colunas que não são únicas, uma linha pode casar com várias.',
      exemplo:
        '-- pacientes e funcionários que vieram da mesma cidade\nSELECT p.Nome AS Paciente, f.Nome AS Funcionario, p.CidadeOrigem\nFROM Pacientes p\nJOIN Funcionarios f ON f.CidadeOrigem = p.CidadeOrigem;',
    },
    pergunta: 'Com que nome Madalena Coutinho trabalha no sanatório?',
    dica: 'Junte Funcionarios com Procurados pela DataNascimento.',
    respostas: ['Celina Duarte', 'Celina', 'irma Celina', 'Celina Duarte enfermeira'],
    solucao:
      'SELECT f.Nome AS NomeNoSanatorio, f.Cargo, p.Nome AS NomeVerdadeiro, p.SinaisParticulares\nFROM Funcionarios f\nJOIN Procurados p ON p.DataNascimento = f.DataNascimento;',
    epilogo:
      'Celina Duarte, enfermeira, nascida em 11/06/1883, a mesma data de Madalena Coutinho. Ela diz ter vindo de Ilhéus e foi admitida em novembro de 1928, subordinada ao Dr. Brand. Todos a chamam de "irmã Celina". Ninguém nunca viu atrás das orelhas dela.',
  },
  {
    id: 5,
    titulo: 'A Última Dose',
    cena: 'consultorio',
    historia: [
      'Você entra no consultório do Dr. Brand enquanto ele dorme. Sobre a mesa há frascos de um líquido verde-escuro que cheira a maré baixa.',
      'As doses de Tintura mudam de mês a mês. O que importa é a dose ATUAL de cada paciente, ou seja, a da prescrição mais recente.',
    ],
    conceito: {
      titulo: 'ROW_NUMBER e "o mais recente de cada grupo"',
      texto:
        '<b>ROW_NUMBER() OVER (PARTITION BY grupo ORDER BY coluna)</b> numera as linhas <i>dentro de cada grupo</i>: 1, 2, 3... e recomeça no próximo grupo.<br>Para pegar "o mais recente de cada paciente", ordene DESC e fique só com as linhas de número 1. Como não dá para usar a função de janela direto no WHERE, coloque a consulta numa CTE (ou subconsulta) e filtre fora.<br>Parentes: <b>RANK</b> e <b>DENSE_RANK</b> (tratam empates).',
      exemplo:
        '-- o paciente mais velho de cada ala\nWITH r AS (\n  SELECT p.Nome, q.Ala, p.DataNascimento,\n         ROW_NUMBER() OVER (PARTITION BY q.Ala ORDER BY p.DataNascimento) AS n\n  FROM Pacientes p JOIN Quartos q ON q.Id = p.QuartoId\n)\nSELECT * FROM r WHERE n = 1;',
    },
    pergunta: "Entre os pacientes com Situacao 'Internado', quem tem a MAIOR dose de Tintura de Sargaço na sua prescrição MAIS RECENTE desse remédio?",
    dica: "Filtre as prescrições da Tintura, numere com ROW_NUMBER() OVER (PARTITION BY PacienteId ORDER BY DataInicio DESC), fique com n = 1, junte com Pacientes (Situacao = 'Internado') e ordene pela dose.",
    respostas: ['Lucia Quaresma', 'Lúcia Quaresma', 'Lucia', 'Quaresma'],
    solucao:
      "WITH Ultimas AS (\n  SELECT p.PacienteId, p.DoseMg, p.DataInicio,\n         ROW_NUMBER() OVER (PARTITION BY p.PacienteId\n                            ORDER BY p.DataInicio DESC) AS n\n  FROM Prescricoes p\n  JOIN Medicamentos m ON m.Id = p.MedicamentoId\n  WHERE m.Nome = 'Tintura de Sargaço'\n)\nSELECT pa.Nome, u.DoseMg, u.DataInicio\nFROM Ultimas u\nJOIN Pacientes pa ON pa.Id = u.PacienteId\nWHERE u.n = 1 AND pa.Situacao = 'Internado'\nORDER BY u.DoseMg DESC;",
    epilogo:
      'Lúcia Quaresma, com 30 mg, a viúva do primeiro desaparecido de Pedra Negra. Repare que Heitor Lacerda já recebeu 60 mg em setembro, mas a dose dele caiu depois. E as doses dos que morreram ou sumiram eram as mais altas de todas: Fausto, 50; Dorotéia, 45.',
  },
  {
    id: 6,
    titulo: 'O Estoque Que Não Fecha',
    cena: 'consultorio',
    historia: [
      'O almoxarifado anota cada frasco que entra e que sai. Se as contas fecham, toda a Tintura veio do laboratório do Dr. Brand.',
      'Mas e se sai mais do que entrou?',
    ],
    conceito: {
      titulo: 'Soma acumulada: SUM() OVER (ORDER BY ...)',
      texto:
        'Uma agregação com <b>OVER</b> não junta as linhas: ela calcula o valor <i>e mantém cada linha</i>. Com <b>ORDER BY</b> dentro do OVER, o SUM vira um <b>total acumulado</b>, como o saldo de um extrato bancário.<br>Para somar entradas e subtrair saídas, transforme a quantidade com CASE: <code>CASE WHEN Tipo = \'Entrada\' THEN Quantidade ELSE -Quantidade END</code>.<br>Use <b>PARTITION BY</b> para ter um saldo separado por produto.',
      exemplo:
        '-- quantos pacientes foram internados até cada data\nSELECT Nome, DataInternacao,\n       COUNT(*) OVER (ORDER BY DataInternacao, Id) AS AcumuladoDeInternacoes\nFROM Pacientes;',
    },
    pergunta: 'Em que data o saldo de Tintura de Sargaço no estoque ficou NEGATIVO pela primeira vez? (AAAA-MM-DD)',
    dica: "Filtre só a Tintura (cuidado: outro remédio também fica negativo!). Calcule SUM(CASE ... ) OVER (ORDER BY DataMovimento, Id) e procure a primeira linha com saldo < 0.",
    respostas: ['19290901', '01091929', '1 de setembro de 1929', '1 setembro 1929'],
    solucao:
      "WITH Saldo AS (\n  SELECT e.DataMovimento, e.Tipo, e.Quantidade, f.Nome AS Responsavel,\n         SUM(CASE WHEN e.Tipo = 'Entrada' THEN e.Quantidade ELSE -e.Quantidade END)\n           OVER (ORDER BY e.DataMovimento, e.Id) AS SaldoAtual\n  FROM MovimentosEstoque e\n  JOIN Medicamentos m ON m.Id = e.MedicamentoId\n  JOIN Funcionarios f ON f.Id = e.ResponsavelId\n  WHERE m.Nome = 'Tintura de Sargaço'\n)\nSELECT TOP 1 * FROM Saldo WHERE SaldoAtual < 0 ORDER BY DataMovimento;",
    epilogo:
      '1º de setembro de 1929: o saldo vai a -55. Alguém aplicou 60 frascos de uma tintura que oficialmente não existia. E quem registra quase todas as saídas é a mesma pessoa: Celina Duarte. A tintura extra veio de fora... talvez do mar.',
  },
  {
    id: 7,
    titulo: 'Rondas da Madrugada',
    cena: 'corredor',
    historia: [
      'Dorotéia sumiu na noite de 14 para 15 de outubro. Três vigias fazem rondas de hora em hora, cada um numa ala, e registram o horário no livro.',
      'Alguém deixou a Ala Leste sem vigia por tempo demais naquela noite.',
    ],
    conceito: {
      titulo: 'LAG com PARTITION BY: intervalos dentro de cada grupo',
      texto:
        'No Caso 1 você usou <b>LAG</b> numa sequência única. Com <b>PARTITION BY</b>, cada grupo tem a sua própria sequência: o LAG de um vigia nunca "enxerga" as rondas de outro.<br>Combine com <b>DATEDIFF(MINUTE, anterior, atual)</b> para medir a distância entre registros.<br>Atenção ao escopo: filtre o período certo <i>antes</i> de calcular, senão o intervalo entre uma noite e outra (ou de outra noite) vira "ruído".',
      exemplo:
        '-- dias entre internações consecutivas em cada ala\nSELECT q.Ala, p.Nome, p.DataInternacao,\n       DATEDIFF(DAY,\n         LAG(p.DataInternacao) OVER (PARTITION BY q.Ala ORDER BY p.DataInternacao),\n         p.DataInternacao) AS DiasDesdeAnterior\nFROM Pacientes p JOIN Quartos q ON q.Id = p.QuartoId;',
    },
    pergunta: 'Na noite de 14 para 15 de outubro de 1929, qual vigia ficou MAIS TEMPO sem registrar uma ronda?',
    dica: "Filtre DataHora BETWEEN '1929-10-14T18:00:00' AND '1929-10-15T06:00:00'. Depois LAG(DataHora) OVER (PARTITION BY VigiaId ORDER BY DataHora) e DATEDIFF(MINUTE, ...). Junte com Funcionarios para ver o nome.",
    respostas: ['Sebastiao Morais', 'Sebastião Morais', 'Sebastiao', 'Morais'],
    solucao:
      "WITH r AS (\n  SELECT f.Nome, ro.Ala, ro.DataHora,\n         DATEDIFF(MINUTE,\n           LAG(ro.DataHora) OVER (PARTITION BY ro.VigiaId ORDER BY ro.DataHora),\n           ro.DataHora) AS MinutosSemRonda\n  FROM Rondas ro\n  JOIN Funcionarios f ON f.Id = ro.VigiaId\n  WHERE ro.DataHora BETWEEN '1929-10-14T18:00:00' AND '1929-10-15T06:00:00'\n)\nSELECT TOP 3 * FROM r ORDER BY MinutosSemRonda DESC;",
    epilogo:
      'Sebastião Morais, vigia da Ala Leste: 240 minutos sem nenhuma ronda, de 00h40 às 04h40. Hugo Penteado cochilou 5 horas, mas na noite ANTERIOR. Sebastião foi admitido em dezembro de 1928, um mês depois da "irmã Celina", e também veio da Bahia.',
  },
  {
    id: 8,
    titulo: 'O Próximo Receptáculo',
    cena: 'porao',
    historia: [
      'No armário de Celina você encontra um caderno com uma única frase, repetida página após página:',
      '"O receptáculo sonhou com o portão. Bebeu a tintura três vezes ou mais. E ainda respira."',
      'Há outro registro de sonho com o portão, desta semana. Alguém vai descer ao porão esta noite. Descubra quem, antes que seja tarde.',
    ],
    conceito: {
      titulo: 'Operações de conjunto: UNION, INTERSECT, EXCEPT',
      texto:
        'Conjuntos combinam resultados de vários SELECTs com <b>as mesmas colunas</b>:<br>• <b>UNION</b>: está em A <i>ou</i> em B (sem repetidos; <b>UNION ALL</b> mantém repetidos)<br>• <b>INTERSECT</b>: está em A <i>e</i> em B<br>• <b>EXCEPT</b>: está em A <i>mas não</i> em B<br>São ótimos para traduzir regras do tipo "cumpre isto E aquilo, MAS NÃO aquilo outro".',
      exemplo:
        '-- quartos ocupados que não ficam na Ala Norte\nSELECT QuartoId FROM Pacientes\nEXCEPT\nSELECT Id FROM Quartos WHERE Ala = \'Norte\';',
    },
    pergunta: 'Quem é o próximo receptáculo?',
    dica: "Três conjuntos de PacienteId: (1) sonhos com '%portão%'; INTERSECT (2) quem tem 3 ou mais prescrições de Tintura (GROUP BY ... HAVING COUNT(*) >= 3); EXCEPT (3) pacientes com Situacao 'Óbito' ou 'Desaparecido'.",
    respostas: ['Elias Marangoni', 'Marangoni', 'Elias', 'Dr Elias Marangoni'],
    solucao:
      "SELECT Nome FROM Pacientes WHERE Id IN (\n  SELECT PacienteId FROM Sonhos WHERE Relato LIKE '%portão%'\n  INTERSECT\n  SELECT p.PacienteId\n  FROM Prescricoes p\n  JOIN Medicamentos m ON m.Id = p.MedicamentoId\n  WHERE m.Nome = 'Tintura de Sargaço'\n  GROUP BY p.PacienteId\n  HAVING COUNT(*) >= 3\n  EXCEPT\n  SELECT Id FROM Pacientes WHERE Situacao IN ('Óbito', 'Desaparecido')\n);",
    epilogo:
      'Elias Marangoni, seu amigo. Quatro doses de tintura e um sonho com o portão há quatro dias.\n\nVocê corre até o quarto 101. A cama está vazia e o lençol, molhado. No porão, a luz verde vem de um poço de pedra que não aparece em nenhuma planta do prédio. Celina, ou melhor, Madalena, canta de costas, e Sebastião segura Elias pelos braços.\n\nVocê joga sal no poço, como aprendeu com as notas de Ignatius Vael. O canto se quebra num grito, Sebastião cai desmaiado e Elias acorda chorando, mas vivo.\n\nQuando a fumaça baixa, Madalena já não está lá. Sobre o poço ficou um mapa molhado da Amazônia, com um círculo desenhado à mão perto do Rio Negro.\n\n— FIM DO CASO 2 —',
  },
];

module.exports = {
  id: 2,
  titulo: 'O Sanatório de Vale Cinzento',
  local: 'Barbacena, Minas Gerais',
  ano: 1929,
  dificuldade: 2,
  banco: 'ValeCinzento',
  resumo: 'Os sobreviventes de Pedra Negra sonham com a mesma cidade. Pacientes começam a sumir.',
  topicos: 'JOIN em cadeia · CASE · STRING_AGG · JOIN sem chave · ROW_NUMBER · soma acumulada · LAG particionado · INTERSECT/EXCEPT',
  musica: 'sanatorio',
  prologoMusica: 'sanatorio',
  fimCena: 'quarto',
  fimTitulo: 'A ALA LESTE DORME EM PAZ',
  fimResumo: 'Você dominou JOINs em cadeia, CASE, funções de texto, STRING_AGG, ROW_NUMBER, totais acumulados, LAG particionado e operações de conjunto.',
  prologo: [
    { cena: 'escritorio', texto: 'Rio de Janeiro, outubro de 1929. Dois anos se passaram desde Pedra Negra, e você ainda acorda ouvindo o mar.' },
    {
      cena: 'escritorio', dim: true, sfx: 'knock',
      documento: { cabecalho: 'SANATÓRIO VALE CINZENTO', sub: 'CORRESPONDÊNCIA DE PACIENTE · ALA LESTE', som: 'type',
        texto: 'Meu amigo,\n\ninternei-me por vontade própria. Os sonhos voltaram.\n\nAqui na Ala Leste todos sonham com a mesma cidade, até quem nunca viu o mar.\n\nVenha. Traga seus arquivos.\n\n— E. M.' },
      texto: 'A letra é de Elias Marangoni, o médico que te chamou a Pedra Negra. Está tremida, como se ele escrevesse no escuro.',
    },
    { cena: 'trem', sfx: 'whoosh', texto: 'Trem até Barbacena, depois uma estrada de terra que sobe a serra dentro da neblina.' },
    { cena: 'sanatorio', texto: 'O Sanatório Vale Cinzento aparece entre os pinheiros: três alas de tijolo escuro e uma só janela acesa, na Ala Leste.' },
    { cena: 'sanatorio', sfx: 'knock', texto: 'A diretora, Dra. Helena Wendt, abre a porta antes de você bater. "Chegou tarde, investigador. Uma paciente sumiu ontem à noite."' },
    { cena: 'titulo', titulo: true, sfx: 'chapter', texto: 'Aperte Enter para começar a investigação.' },
  ],
  capitulos,
};
