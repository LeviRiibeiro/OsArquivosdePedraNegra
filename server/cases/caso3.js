// CASO 3: avançado. Banco Arapua.
const capitulos = [
  {
    id: 1,
    titulo: 'A Quem o Rádio Obedece',
    cena: 'radio',
    historia: [
      'Manaus, 28 de março de 1931. O posto de rádio da Sociedade Geográfica guarda o registro de tudo o que a Expedição Arapuã fez, transmitiu e carregou.',
      'Na lista oficial, o operador de rádio Tomás Vidal responde ao Coronel Aurélio Bastos. Mas a ficha de cada membro diz quem é o superior DIRETO dele, e a cadeia sobe por vários níveis.',
    ],
    conceito: {
      titulo: 'CTE recursiva: subindo (ou descendo) uma hierarquia',
      texto:
        'Uma <b>CTE recursiva</b> tem duas partes ligadas por <b>UNION ALL</b>:<br>• a <b>âncora</b>, que é o ponto de partida (uma ou mais linhas);<br>• a <b>parte recursiva</b>, que faz JOIN da tabela com a própria CTE para dar "mais um passo".<br>O SQL Server repete a parte recursiva até ela não devolver mais nada. Assim você percorre árvores de qualquer profundidade: chefes, categorias, genealogias...<br>Guarde um contador de <code>Nivel</code> para saber quantos passos deu. O limite padrão é de 100 níveis (<code>OPTION (MAXRECURSION n)</code>).',
      exemplo:
        "-- todos os subordinados do Coronel, em qualquer nível\nWITH Equipe AS (\n  SELECT Id, Nome, Funcao, 0 AS Nivel\n  FROM Membros WHERE Nome = 'Aurélio Bastos'\n  UNION ALL\n  SELECT m.Id, m.Nome, m.Funcao, e.Nivel + 1\n  FROM Membros m\n  JOIN Equipe e ON m.SuperiorId = e.Id\n)\nSELECT * FROM Equipe ORDER BY Nivel;",
    },
    pergunta: 'Seguindo os superiores de Tomás Vidal até o topo da cadeia, a quem ele responde em última instância?',
    dica: 'Âncora: o próprio Tomás. Passo recursivo: JOIN Membros m ON m.Id = cadeia.SuperiorId (você sobe pegando o superior de quem já está na CTE). O topo é quem tem SuperiorId NULL.',
    respostas: ['Madalena Coutinho', 'Madalena', 'Coutinho'],
    solucao:
      "WITH Cadeia AS (\n  SELECT Id, Nome, Funcao, SuperiorId, 0 AS Nivel\n  FROM Membros WHERE Nome = 'Tomás Vidal'\n  UNION ALL\n  SELECT m.Id, m.Nome, m.Funcao, m.SuperiorId, c.Nivel + 1\n  FROM Membros m\n  JOIN Cadeia c ON m.Id = c.SuperiorId\n)\nSELECT Nivel, Nome, Funcao FROM Cadeia ORDER BY Nivel;",
    epilogo:
      'Tomás → Nestor Gama, o mateiro → Bento Salgado, ajudante de cozinha → Madalena Coutinho, cozinheira. A expedição tinha duas cadeias de comando, e a que controlava o rádio terminava na cozinha. Bento Salgado, você lembra, também recusou a vacina em Pedra Negra.',
  },
  {
    id: 2,
    titulo: 'O Inventário',
    cena: 'acampamento',
    historia: [
      'O chefe dos carregadores registrava o inventário de cada acampamento num formato estranho para 1931: chaves, colchetes, aspas. O telegrafista chamou aquilo de "a notação do engenheiro".',
      'A cozinheira estava procurando alguma coisa. Descubra onde ela encontrou.',
    ],
    conceito: {
      titulo: 'JSON: OPENJSON e JSON_VALUE',
      texto:
        'Colunas de texto podem guardar <b>JSON</b>. O SQL Server consegue ler esse conteúdo:<br>• <b>JSON_VALUE(coluna, \'$.campo\')</b> extrai um valor simples;<br>• <b>OPENJSON(coluna, \'$.lista\') WITH (nome tipo \'$.campo\', ...)</b> transforma um array JSON em <i>linhas e colunas</i>.<br>Como OPENJSON é uma função que devolve tabela e depende de cada linha, você liga as duas com <b>CROSS APPLY</b>, uma espécie de "JOIN com uma função".<br>Procurar com LIKE no texto JSON inteiro é tentador... e perigoso.',
      exemplo:
        "SELECT i.DataRegistro,\n       JSON_VALUE(i.Dados, '$.responsavel') AS Responsavel,\n       it.nome, it.qtd\nFROM Inventarios i\nCROSS APPLY OPENJSON(i.Dados, '$.itens')\n     WITH (nome NVARCHAR(50) '$.nome', qtd INT '$.qtd') it\nWHERE it.nome = 'Lampião';",
    },
    pergunta: "Em qual acampamento o item 'Pedra negra' aparece pela PRIMEIRA vez na lista de itens do inventário?",
    dica: "CROSS APPLY OPENJSON(Dados, '$.itens') WITH (nome ..., qtd ...), filtre nome = 'Pedra negra', junte com Acampamentos e ordene por DataRegistro. (Um LIKE no JSON todo cai numa observação que diz justamente que NÃO acharam.)",
    respostas: ['Pedral dos Macacos', 'Pedral'],
    solucao:
      "SELECT TOP 1 a.Nome, i.DataRegistro, it.qtd\nFROM Inventarios i\nJOIN Acampamentos a ON a.Id = i.AcampamentoId\nCROSS APPLY OPENJSON(i.Dados, '$.itens')\n     WITH (nome NVARCHAR(50) '$.nome', qtd INT '$.qtd') it\nWHERE it.nome = 'Pedra negra'\nORDER BY i.DataRegistro;",
    epilogo:
      'Pedral dos Macacos, 18 de fevereiro: uma pedra negra, "guardada pela cozinheira". Dois dias depois, o primeiro desaparecimento. A cada acampamento as pedras se multiplicam: 3, 7, 12... e no Poço Sem Fundo, "as pedras estão quentes".',
  },
  {
    id: 3,
    titulo: 'A Voz Depois do Silêncio',
    cena: 'radio',
    historia: [
      'O telegrafista de Manaus está pálido. "Algumas mensagens chegaram às 3h33, numa frequência que ninguém devia usar. E teve uma voz que eu reconheci... de alguém que já tinha sumido."',
      'Para cada pessoa dada como desaparecida, descubra quando foi a ÚLTIMA transmissão que ela mesma fez.',
    ],
    conceito: {
      titulo: 'CROSS APPLY / OUTER APPLY com TOP',
      texto:
        '<b>APPLY</b> executa uma subconsulta <i>para cada linha</i> da tabela da esquerda, e a subconsulta pode usar as colunas dessa linha. É o jeito mais direto de resolver "os N mais recentes de cada um":<br><code>CROSS APPLY (SELECT TOP 1 ... WHERE x.Id = t.Id ORDER BY Data DESC)</code><br>• <b>CROSS APPLY</b> descarta quem não tem resultado (como INNER JOIN);<br>• <b>OUTER APPLY</b> mantém, com NULLs (como LEFT JOIN).',
      exemplo:
        '-- as 2 últimas transmissões de cada acampamento\nSELECT a.Nome, t.DataHora, t.Mensagem\nFROM Acampamentos a\nOUTER APPLY (\n  SELECT TOP 2 DataHora, Mensagem\n  FROM Transmissoes\n  WHERE AcampamentoId = a.Id\n  ORDER BY DataHora DESC\n) t;',
    },
    pergunta: 'Quem fez uma transmissão DEPOIS da data em que foi dado como desaparecido?',
    dica: "Parta de Ocorrencias (Tipo = 'Desaparecimento') + Membros. CROSS APPLY (SELECT TOP 1 ... FROM Transmissoes WHERE OperadorId = m.Id ORDER BY DataHora DESC) e compare a data dessa última transmissão com a data do desaparecimento.",
    respostas: ['Ilse Bauer', 'Ilse', 'Bauer'],
    solucao:
      "SELECT m.Nome, o.Data AS Desapareceu, u.DataHora AS UltimaTransmissao, u.Mensagem\nFROM Ocorrencias o\nJOIN Membros m ON m.Id = o.MembroId\nCROSS APPLY (\n  SELECT TOP 1 t.DataHora, t.Mensagem\n  FROM Transmissoes t\n  WHERE t.OperadorId = m.Id\n  ORDER BY t.DataHora DESC\n) u\nWHERE o.Tipo = 'Desaparecimento'\n  AND u.DataHora > o.Data;",
    epilogo:
      'Ilse Bauer, a cartógrafa, sumiu no nevoeiro da Clareira dos Ecos em 26 de fevereiro. No dia 6 de março, às 3h33, transmitiu da Cidade de Pedra: "Eles cantam aqui embaixo. Venham. Está tão quente." Quem segurava o microfone?',
  },
  {
    id: 4,
    titulo: 'A Inscrição',
    cena: 'ruinas',
    historia: [
      'Beatriz Montenegro, a geóloga, copiou as inscrições das pedras como sequências de números, um código por glifo. Ilse, antes de sumir, montou a tabela de tradução.',
      'A inscrição maior está no portal da Cidade de Pedra.',
    ],
    conceito: {
      titulo: 'STRING_SPLIT com ordinal + STRING_AGG',
      texto:
        '<b>STRING_SPLIT(texto, separador, 1)</b> quebra um texto em linhas. O terceiro argumento (<code>1</code>) adiciona a coluna <b>ordinal</b> com a posição de cada pedaço (SQL Server 2022 ou mais novo). Sem ela você perde a ordem!<br>Depois é um JOIN normal para traduzir cada pedaço, e <b>STRING_AGG ... WITHIN GROUP (ORDER BY ordinal)</b> para remontar o texto. Lembre que <code>value</code> vem como texto: use <b>CAST(value AS INT)</b> para comparar com números.',
      exemplo:
        "SELECT s.ordinal, s.value\nFROM STRING_SPLIT('ar,terra,fogo,agua', ',', 1) s\nORDER BY s.ordinal;",
    },
    pergunta: 'O que diz a inscrição do portal da Cidade de Pedra?',
    dica: "Inscricoes (Local = 'Cidade de Pedra') CROSS APPLY STRING_SPLIT(Sequencia, ',', 1) s, JOIN Glifos g ON g.Codigo = CAST(s.value AS INT), e STRING_AGG(g.Letra, '') WITHIN GROUP (ORDER BY s.ordinal).",
    respostas: ['ele acorda quando tres somem', 'ele acorda quando três somem'],
    solucao:
      "SELECT STRING_AGG(g.Letra, '') WITHIN GROUP (ORDER BY s.ordinal) AS Frase\nFROM Inscricoes i\nCROSS APPLY STRING_SPLIT(i.Sequencia, ',', 1) s\nJOIN Glifos g ON g.Codigo = CAST(s.value AS INT)\nWHERE i.Local = 'Cidade de Pedra';",
    epilogo:
      '"ELE ACORDA QUANDO TRÊS SOMEM." Raimundo, Ilse e o Dr. Ruiz: três desaparecidos, três acampamentos. A inscrição do Poço Sem Fundo, copiada por Lauro, diz só "DORME". Por enquanto.',
  },
  {
    id: 5,
    titulo: 'A Respiração da Terra',
    cena: 'selva',
    historia: [
      'No Lago Escuro, Beatriz deixou um magnetômetro ligado o dia inteiro, com uma leitura a cada 10 minutos. Ela anotou: "Acima de 80 microtesla, a bússola gira e as pessoas ouvem o canto."',
      'Os picos não são aleatórios: vêm em blocos, como uma respiração. Descubra quanto durou o fôlego mais longo.',
    ],
    conceito: {
      titulo: 'Gaps and islands (lacunas e ilhas)',
      texto:
        'Problema clássico: achar <b>sequências contínuas</b> ("ilhas") dentro de uma série.<br>Truque: numere só as linhas que atendem à condição com <b>ROW_NUMBER()</b>. Dentro de uma ilha, a data e o número crescem juntos, então <code>data - (número × passo)</code> dá o <b>mesmo valor</b> para toda a ilha. Esse valor vira a chave do GROUP BY.<br>Aqui o passo é de 10 minutos: <code>DATEADD(MINUTE, -10 * rn, DataHora)</code>.',
      exemplo:
        "-- ilhas de dias consecutivos em que houve transmissão\nWITH d AS (\n  SELECT DISTINCT CAST(DataHora AS DATE) AS Dia FROM Transmissoes\n), n AS (\n  SELECT Dia, DATEADD(DAY, -ROW_NUMBER() OVER (ORDER BY Dia), Dia) AS Grupo FROM d\n)\nSELECT MIN(Dia) AS Inicio, MAX(Dia) AS Fim, COUNT(*) AS Dias\nFROM n GROUP BY Grupo ORDER BY Inicio;",
    },
    pergunta: 'Quantos minutos durou o MAIOR período contínuo de leituras acima de 80 microtesla? (da primeira à última leitura do período)',
    dica: 'Filtre Microtesla > 80, numere com ROW_NUMBER() OVER (ORDER BY DataHora), agrupe por DATEADD(MINUTE, -10 * rn, DataHora) e calcule DATEDIFF(MINUTE, MIN(DataHora), MAX(DataHora)) em cada grupo.',
    respostas: ['150', '150 minutos', '150 min'],
    solucao:
      'WITH Altas AS (\n  SELECT DataHora,\n         ROW_NUMBER() OVER (ORDER BY DataHora) AS rn\n  FROM Leituras\n  WHERE Microtesla > 80\n), Ilhas AS (\n  SELECT DataHora, DATEADD(MINUTE, -10 * rn, DataHora) AS Grupo\n  FROM Altas\n)\nSELECT MIN(DataHora) AS Inicio, MAX(DataHora) AS Fim,\n       DATEDIFF(MINUTE, MIN(DataHora), MAX(DataHora)) AS Minutos\nFROM Ilhas\nGROUP BY Grupo\nORDER BY Minutos DESC;',
    epilogo:
      '150 minutos, das 9h10 às 11h40. À noite houve dois blocos de 50 minutos, separados por uma única leitura normal às 20h40, como se algo tivesse prendido a respiração. Quem junta os dois num bloco só erra a conta.',
  },
  {
    id: 6,
    titulo: 'O Caminho Mais Curto',
    cena: 'rio',
    historia: [
      'Uma equipe de resgate vai sair de Manaus amanhã. Eles só podem usar as trilhas que a expedição abriu a facão, e cada trilha só vale num sentido: do acampamento de origem para o de destino.',
      'Cada quilômetro a menos é uma noite a menos na selva.',
    ],
    conceito: {
      titulo: 'CTE recursiva em grafos: todos os caminhos',
      texto:
        'A mesma recursão das hierarquias percorre <b>grafos</b>: a âncora são as trilhas que saem da origem, e cada passo recursivo anda mais uma trilha a partir de onde você parou.<br>Leve junto o que interessa: o <b>total acumulado</b> (soma das distâncias) e a <b>rota</b> como texto (<code>CONCAT(rota, \'>\', destino)</code>), que serve também para evitar ciclos (<code>WHERE rota NOT LIKE ...</code>).<br>No fim, filtre os caminhos que chegaram ao destino e ordene pelo total.<br>Dica de tipo: na CTE recursiva, as colunas de texto precisam ter o <i>mesmo tipo</i> nas duas partes, então use CAST.',
      exemplo:
        "-- todos os lugares alcançáveis a partir do Igarapé Torto (Id 2)\nWITH Alcance AS (\n  SELECT DestinoId, DistanciaKm AS Km, 1 AS Passos\n  FROM Trilhas WHERE OrigemId = 2\n  UNION ALL\n  SELECT t.DestinoId, a.Km + t.DistanciaKm, a.Passos + 1\n  FROM Alcance a JOIN Trilhas t ON t.OrigemId = a.DestinoId\n)\nSELECT * FROM Alcance;",
    },
    pergunta: 'Qual a MENOR distância, em km, da Base Arapuã até a Cidade de Pedra, seguindo as trilhas?',
    dica: 'Âncora: trilhas com OrigemId = 1. Passo: JOIN Trilhas t ON t.OrigemId = caminho.Atual, somando DistanciaKm. No final: WHERE Atual = 7 ORDER BY Total.',
    respostas: ['45', '45 km', '45km'],
    solucao:
      "WITH Caminhos AS (\n  SELECT DestinoId AS Atual, DistanciaKm AS Total,\n         CAST(CONCAT('1>', DestinoId) AS NVARCHAR(200)) AS Rota\n  FROM Trilhas WHERE OrigemId = 1\n  UNION ALL\n  SELECT t.DestinoId, c.Total + t.DistanciaKm,\n         CAST(CONCAT(c.Rota, '>', t.DestinoId) AS NVARCHAR(200))\n  FROM Caminhos c\n  JOIN Trilhas t ON t.OrigemId = c.Atual\n)\nSELECT TOP 5 Total, Rota\nFROM Caminhos\nWHERE Atual = 7\nORDER BY Total;",
    epilogo:
      '45 km: Base → Igarapé Torto → Pedral dos Macacos → Poço Sem Fundo → Cidade de Pedra. O caminho mais curto passa pelo Poço. Por um quilômetro, o caminho pelo Lago Escuro perde.',
  },
  {
    id: 7,
    titulo: 'Sempre Presente',
    cena: 'acampamento',
    historia: [
      'Três pessoas sumiram em três acampamentos diferentes. A seita precisava de alguém lá para conduzir cada vítima ao escuro.',
      'O Coronel ficou para trás no Lago Escuro, a geóloga não foi ao Lago, a cozinheira não pisou na Clareira... Quem esteve em TODOS os acampamentos onde houve desaparecimento?',
    ],
    conceito: {
      titulo: 'Divisão relacional ("para todos")',
      texto:
        'Perguntas com "<b>todos</b>" (o aluno que fez <i>todas</i> as matérias, o cliente que comprou <i>todos</i> os produtos) se chamam <b>divisão relacional</b>. Duas formas clássicas:<br>• <b>NOT EXISTS duplo</b>: "não existe acampamento com desaparecimento em que ele <i>não</i> esteve";<br>• <b>contagem</b>: agrupe as presenças nesses acampamentos e compare <code>COUNT(DISTINCT ...)</code> com o total de acampamentos exigidos.',
      exemplo:
        "-- membros que passaram por TODOS os acampamentos de 1 a 3\nSELECT MembroId\nFROM Presencas\nWHERE AcampamentoId IN (1, 2, 3)\nGROUP BY MembroId\nHAVING COUNT(DISTINCT AcampamentoId) = 3;",
    },
    pergunta: 'Quem esteve presente em TODOS os acampamentos onde houve um desaparecimento?',
    dica: "SELECT de Membros m WHERE NOT EXISTS (acampamento de Ocorrencias com Tipo = 'Desaparecimento' WHERE NOT EXISTS (presença de m nesse acampamento)).",
    respostas: ['Nestor Gama', 'Nestor', 'Gama'],
    solucao:
      "SELECT m.Nome, m.Funcao\nFROM Membros m\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM Ocorrencias o\n  WHERE o.Tipo = 'Desaparecimento'\n    AND NOT EXISTS (\n      SELECT 1 FROM Presencas p\n      WHERE p.MembroId = m.Id\n        AND p.AcampamentoId = o.AcampamentoId\n    )\n);",
    epilogo:
      'Nestor Gama, o mateiro, o homem que escolhia por onde a expedição andava. Esteve no Pedral, na Clareira e no Lago, sempre na noite do desaparecimento. Ele não guiava a expedição para a Cidade de Pedra. Guiava as vítimas até os lugares certos.',
  },
  {
    id: 8,
    titulo: 'Onde Ele Acorda',
    cena: 'ruinas_ritual',
    historia: [
      '"Ele acorda quando três somem." Os três já sumiram. A última transmissão de Tomás, de 9 de março, corta no meio: "Base, base... ela está chegando. Ele acorda quando..."',
      'Ilse anotou na margem do mapa: "O centro dos três sacrifícios é o umbigo do sonhador."',
      'Calcule o ponto médio entre os três acampamentos dos desaparecimentos. O acampamento mais próximo desse ponto é onde Madalena vai fazer o ritual.',
    ],
    conceito: {
      titulo: 'Juntando tudo: CTE + AVG + CROSS JOIN + funções matemáticas',
      texto:
        'Problemas de verdade misturam técnicas:<br>• uma <b>CTE</b> calcula um valor de referência (aqui, a média das coordenadas com <b>AVG</b>);<br>• um <b>CROSS JOIN</b> com essa CTE de uma linha coloca a referência ao lado de <i>cada</i> linha da outra tabela;<br>• funções matemáticas como <b>SQRT</b>, <b>SQUARE</b>, <b>ABS</b>, <b>POWER</b> e <b>ROUND</b> fazem a conta.<br>Distância simples entre dois pontos: <code>SQRT(SQUARE(lat1 - lat2) + SQUARE(lon1 - lon2))</code> (para esta escala, serve).',
      exemplo:
        '-- distância de cada acampamento até a Base Arapuã\nWITH base AS (SELECT Latitude, Longitude FROM Acampamentos WHERE Id = 1)\nSELECT a.Nome,\n       ROUND(SQRT(SQUARE(a.Latitude - b.Latitude) + SQUARE(a.Longitude - b.Longitude)), 4) AS Dist\nFROM Acampamentos a CROSS JOIN base b\nORDER BY Dist;',
    },
    pergunta: 'Qual acampamento fica mais perto do ponto central dos três desaparecimentos?',
    dica: "CTE: AVG(Latitude) e AVG(Longitude) dos acampamentos das Ocorrencias com Tipo = 'Desaparecimento'. Depois CROSS JOIN com Acampamentos, calcule SQRT(SQUARE(...) + SQUARE(...)) e pegue o menor.",
    respostas: ['Poco Sem Fundo', 'Poço Sem Fundo', 'Poco', 'Poço'],
    solucao:
      "WITH Centro AS (\n  SELECT AVG(a.Latitude) AS Lat, AVG(a.Longitude) AS Lon\n  FROM Ocorrencias o\n  JOIN Acampamentos a ON a.Id = o.AcampamentoId\n  WHERE o.Tipo = 'Desaparecimento'\n)\nSELECT TOP 1 a.Nome,\n       SQRT(SQUARE(a.Latitude - c.Lat) + SQUARE(a.Longitude - c.Lon)) AS Distancia\nFROM Acampamentos a\nCROSS JOIN Centro c\nORDER BY Distancia;",
    epilogo:
      'O Poço Sem Fundo, onde a pedra jogada nunca bateu no chão.\n\nA equipe de resgate chega pelo caminho de 45 km. Junto ao poço, as pedras negras formam um círculo, quentes como brasa. Madalena canta na beira, Nestor e Bento seguram tochas, e lá de baixo sobe uma voz que fala com a boca de Ilse.\n\nVocê lê de trás para frente a inscrição do portal: SOMEM TRES QUANDO ACORDA ELE. Cada palavra apaga uma pedra. Quando a última esfria, o poço solta um suspiro longo e a terra fica imóvel.\n\nMadalena olha para você uma última vez, sorri e se deixa cair no poço. Não se ouve o corpo bater.\n\nNa viagem de volta, Lauro Pinheiro, o único operador de rádio que sobreviveu, conta que às vezes ainda ouve, às 3h33, um ronco profundo, como alguém que se vira no sono.\n\n— FIM DO CASO 3 —',
  },
];

module.exports = {
  id: 3,
  titulo: 'O Silêncio da Expedição Arapuã',
  local: 'Rio Negro, Amazonas',
  ano: 1931,
  dificuldade: 3,
  banco: 'Arapua',
  resumo: 'Uma expedição atrás de uma cidade de pedra negra ficou em silêncio. Só restaram os registros do rádio.',
  topicos: 'CTE recursiva · JSON · APPLY · STRING_SPLIT · gaps & islands · caminhos em grafo · divisão relacional',
  musica: 'selva',
  prologoMusica: 'selva',
  fimCena: 'rio',
  fimTitulo: 'O SONHADOR VIROU-SE NO SONO',
  fimResumo: 'Você dominou CTEs recursivas, JSON, APPLY, STRING_SPLIT, gaps & islands, caminhos em grafos e divisão relacional. Isso é SQL de gente grande.',
  prologo: [
    { cena: 'manaus', texto: 'Manaus, março de 1931. Calor, chuva e o cheiro doce da borracha, que já não vale nada.' },
    {
      cena: 'manaus', dim: true,
      documento: { cabecalho: 'SOCIEDADE GEOGRÁFICA DO BRASIL', sub: 'TELEGRAMMA · CONFIDENCIAL', som: 'morse',
        texto: 'EXPEDICAO ARAPUA EM SILENCIO HA 19 DIAS PT ULTIMA MENSAGEM FALAVA EM CIDADE DE PEDRA NEGRA PT ARQUIVOS DO POSTO DE RADIO A SUA DISPOSICAO PT RESGATE PARTE EM BREVE' },
      texto: 'Pedra negra. Você relê a palavra três vezes.',
    },
    { cena: 'rio', sfx: 'whoosh', texto: 'A expedição subiu o Rio Negro em janeiro, com catorze pessoas, um rádio e a promessa de encontrar uma cidade que nenhum mapa mostra.' },
    { cena: 'radio', texto: 'No posto de rádio de Manaus, o telegrafista guardou tudo: transmissões, inventários, leituras de instrumentos. Até as que ele preferia esquecer.' },
    { cena: 'radio', texto: 'Na lista de tripulantes, entre carregadores e cientistas, a cozinheira assinou com o nome verdadeiro: Madalena Coutinho.' },
    { cena: 'titulo', titulo: true, sfx: 'chapter', texto: 'Aperte Enter para começar a investigação.' },
  ],
  capitulos,
};
