const capitulos = [
  {
    id: 1,
    titulo: 'O Chamado',
    cena: 'estacao',
    historia: [
      'Pedra Negra, litoral da Bahia. 18 de julho de 1927.',
      'O trem das seis te deixa numa estação vazia. Cheiro de sal e de algo podre que vem do mar. Você veio do Instituto de Estudos Ocultos, no Rio, por causa de um telegrama.',
      'Ninguém te espera na plataforma. A agência dos Correios guarda cópias de todos os telegramas da vila. Comece por eles e descubra quem te chamou.',
    ],
    conceito: {
      titulo: 'SELECT e FROM',
      texto:
        'Toda consulta começa assim: <b>SELECT</b> diz quais colunas você quer e <b>FROM</b> diz de qual tabela. O asterisco (<b>*</b>) quer dizer "todas as colunas".',
      exemplo: 'SELECT * FROM Moradores;',
    },
    pergunta: 'Quem assinou o telegrama enviado ao Instituto de Estudos Ocultos?',
    dica: 'Olhe a tabela Telegramas inteira: SELECT * FROM Telegramas; e leia a coluna Destinatario.',
    respostas: ['Elias Marangoni', 'Marangoni'],
    solucao: 'SELECT * FROM Telegramas;',
    epilogo:
      'Dr. Elias Marangoni, o médico da vila. A mensagem dele é curta: "Cinco já se foram. Procure o faroleiro. Ele viu as luzes sob a água." E tem outro telegrama estranho, assinado por um tal Otaviano Rezende: "Os intervalos se encurtam como prometido." Guarde isso.',
  },
  {
    id: 2,
    titulo: 'O Homem da Luz',
    cena: 'farol',
    historia: [
      'O consultório do Dr. Marangoni está trancado. Um bilhete na porta diz: "Fui ao Recife Negro. Volto ao anoitecer."',
      'O telegrama falava de um faroleiro que viu luzes sob a água. A vila tem um censo com todos os moradores. Encontre o faroleiro.',
    ],
    conceito: {
      titulo: 'Escolhendo colunas e filtrando com WHERE',
      texto:
        'Você pode listar só as colunas que interessam, separadas por vírgula. Com <b>WHERE</b> você filtra as linhas: só voltam as que atendem à condição. Texto vai entre aspas simples.',
      exemplo: "SELECT Nome, Bairro\nFROM Moradores\nWHERE Bairro = 'Centro';",
    },
    pergunta: 'Qual é o nome do faroleiro de Pedra Negra?',
    dica: "Filtre a tabela Moradores pela coluna Profissao. Exemplo: WHERE Profissao = '...'",
    respostas: ['Tobias Feitosa', 'Tobias'],
    solucao: "SELECT Nome, Endereco\nFROM Moradores\nWHERE Profissao = 'Faroleiro';",
    epilogo:
      'Tobias Feitosa, morador do próprio Farol de Pedra Negra. Você sobe a trilha das pedras ao entardecer. A porta do farol está escancarada e a lente lá em cima está fria. Não tem ninguém.',
  },
  {
    id: 3,
    titulo: 'Os Que Partiram',
    cena: 'farol_apagado',
    historia: [
      'Dentro do farol, o diário de Tobias termina no meio de uma frase: "As luzes voltaram, mais perto. Estão contando os dias e o número de dias diminui..."',
      'O delegado guarda um registro de cada desaparecimento. Descubra onde foi visto o desaparecido mais recente. Talvez você já saiba quem é.',
    ],
    conceito: {
      titulo: 'ORDER BY e TOP',
      texto:
        '<b>ORDER BY</b> ordena o resultado. <b>ASC</b> vai do menor para o maior (é o padrão) e <b>DESC</b> do maior para o menor. Datas também ordenam assim: DESC deixa as mais recentes primeiro. <b>TOP n</b> (uma particularidade do SQL Server) devolve só as primeiras n linhas.',
      exemplo: 'SELECT TOP 3 Nome, DataNascimento\nFROM Moradores\nORDER BY DataNascimento ASC;',
    },
    pergunta: 'Qual foi o último local onde foi visto o desaparecido mais recente?',
    dica: 'Ordene a tabela Desaparecimentos pela DataDesaparecimento em ordem decrescente (DESC) e pegue o TOP 1.',
    respostas: ['Farol de Pedra Negra', 'Farol', 'O Farol'],
    solucao: 'SELECT TOP 1 *\nFROM Desaparecimentos\nORDER BY DataDesaparecimento DESC;',
    epilogo:
      'Farol de Pedra Negra, hoje, 18 de julho. O MoradorId é 1: o próprio Tobias Feitosa. "A luz do farol apagou às 3h." Você chegou tarde demais. E as datas na tabela... os intervalos entre elas parecem diminuir.',
  },
  {
    id: 4,
    titulo: 'A Seção Restrita',
    cena: 'biblioteca',
    historia: [
      'No caderno de Rosa Valadares, a quinta vítima, alguém anotou à margem: "Tudo está no livro das marés. Seção Restrita."',
      'A bibliotecária Clara Moniz te deixa ver o catálogo, mas não o livro. Descubra quem o escreveu.',
    ],
    conceito: {
      titulo: 'LIKE e condições combinadas (AND / OR)',
      texto:
        '<b>LIKE</b> procura padrões em texto. O <b>%</b> representa "qualquer coisa": <code>LIKE \'%mar%\'</code> acha "mar" em qualquer parte do texto. Com <b>AND</b> as duas condições precisam valer; com <b>OR</b> basta uma.<br>Neste banco, buscas não diferenciam maiúsculas nem acentos (collation <i>CI_AI</i>).',
      exemplo: "SELECT Titulo, Autor\nFROM Livros\nWHERE Titulo LIKE '%peixe%'\n   OR Autor LIKE 'Olga%';",
    },
    pergunta: "Na seção 'Restrita', há um livro cujo título fala de marés. Quem é o autor?",
    dica: "Combine duas condições: o Titulo contém 'mares' (LIKE com %) E a Secao é 'Restrita'.",
    respostas: ['Ignatius Vael', 'Vael'],
    solucao: "SELECT Titulo, Autor, AnoPublicacao\nFROM Livros\nWHERE Titulo LIKE '%mares%'\n  AND Secao = 'Restrita';",
    epilogo:
      '"O Códice das Marés Negras", de Ignatius Vael, 1661. Clara fica pálida quando você fala o título: "Esse livro não está na estante faz meses."',
  },
  {
    id: 5,
    titulo: 'O Lugar Que Chama',
    cena: 'recife',
    historia: [
      'Os pescadores do Porto Velho não olham nos seus olhos. Um deles cospe no chão e diz só: "O mar escolhe o lugar."',
      'Será que existe um lugar onde as pessoas somem mais do que em outros? Agrupe os desaparecimentos por local.',
    ],
    conceito: {
      titulo: 'GROUP BY e COUNT',
      texto:
        '<b>GROUP BY</b> junta as linhas que têm o mesmo valor numa coluna. Com funções de agregação como <b>COUNT(*)</b>, <b>SUM</b>, <b>AVG</b>, <b>MIN</b> e <b>MAX</b> você calcula algo para cada grupo. Use <b>AS</b> para dar um nome à coluna calculada.',
      exemplo: 'SELECT Bairro, COUNT(*) AS Total\nFROM Moradores\nGROUP BY Bairro\nORDER BY Total DESC;',
    },
    pergunta: 'Em qual local mais gente desapareceu?',
    dica: 'Agrupe a tabela Desaparecimentos pela coluna UltimoLocalVisto e conte com COUNT(*).',
    respostas: ['Recife Negro', 'Recife', 'O Recife Negro'],
    solucao: 'SELECT UltimoLocalVisto, COUNT(*) AS Total\nFROM Desaparecimentos\nGROUP BY UltimoLocalVisto\nORDER BY Total DESC;',
    epilogo:
      'O Recife Negro, três vezes. É uma formação de rochas a uma milha da costa, que só aparece na maré baixa. Na hora em que você lê o nome, a maré lá fora parece subir de uma vez, como uma respiração.',
  },
  {
    id: 6,
    titulo: 'Barcos na Madrugada',
    cena: 'cais',
    historia: [
      'Ninguém chega ao Recife Negro a nado. Alguém está levando as vítimas de barco, e de madrugada, quando a vila dorme.',
      'O capitão do porto anota toda saída no Diário de Bordo. Procure um barco que sai sempre antes do amanhecer.',
    ],
    conceito: {
      titulo: 'Funções de data e HAVING',
      texto:
        '<b>DATEPART(HOUR, coluna)</b> extrai a hora de uma data. Também funciona com YEAR, MONTH, DAY e MINUTE.<br><b>WHERE</b> filtra linhas <i>antes</i> de agrupar. <b>HAVING</b> filtra grupos <i>depois</i> de agrupar, por isso aceita COUNT(*) e outras agregações.',
      exemplo:
        'SELECT Embarcacao, COUNT(*) AS Saidas\nFROM DiarioDeBordo\nWHERE DATEPART(MONTH, DataHoraSaida) = 7\nGROUP BY Embarcacao\nHAVING COUNT(*) > 1;',
    },
    pergunta: 'Qual embarcação saiu do porto entre meia-noite e 3h59 da manhã pelo menos 3 vezes?',
    dica: 'Filtre com WHERE DATEPART(HOUR, DataHoraSaida) < 4, agrupe por Embarcacao e use HAVING COUNT(*) >= 3.',
    respostas: ['Estrela Afogada', 'A Estrela Afogada'],
    solucao:
      'SELECT Embarcacao, Capitao, COUNT(*) AS SaidasNaMadrugada\nFROM DiarioDeBordo\nWHERE DATEPART(HOUR, DataHoraSaida) < 4\nGROUP BY Embarcacao, Capitao\nHAVING COUNT(*) >= 3;',
    epilogo:
      'A Estrela Afogada, do capitão Josué Abranches. Foram quatro saídas de madrugada, todas para o Recife Negro e todas na mesma data de um desaparecimento. O Santa Luzia sai mais vezes no total, mas quase nunca de madrugada.',
  },
  {
    id: 7,
    titulo: 'O Livro Que Não Voltou',
    cena: 'biblioteca',
    historia: [
      'Clara Moniz abre o livro de empréstimos. As páginas guardam números, não nomes: LivroId, MoradorId. "Foi o antigo bibliotecário que organizou assim", ela se desculpa.',
      'O Códice das Marés Negras foi retirado várias vezes. Descubra quem está com ele agora.',
    ],
    conceito: {
      titulo: 'INNER JOIN e IS NULL',
      texto:
        '<b>JOIN</b> junta tabelas que se relacionam: <code>ON</code> diz quais colunas precisam bater (uma chave estrangeira com uma chave primária). Apelidos curtos (<code>e</code>, <code>m</code>) deixam a consulta mais legível. Você pode encadear vários JOINs.<br>Para testar valores vazios use <b>IS NULL</b> ou <b>IS NOT NULL</b>. Escrever <code>= NULL</code> não funciona!',
      exemplo:
        'SELECT m.Nome, d.DataDesaparecimento\nFROM Desaparecimentos d\nINNER JOIN Moradores m ON m.Id = d.MoradorId;',
    },
    pergunta: 'Quem retirou o Códice das Marés Negras e nunca o devolveu?',
    dica: 'Junte Emprestimos com Livros (LivroId) e com Moradores (MoradorId). Filtre pelo título do livro e por DataDevolucao IS NULL.',
    respostas: ['Josue Abranches', 'Josué Abranches', 'Abranches', 'Josue'],
    solucao:
      "SELECT m.Nome, e.DataRetirada, e.DataDevolucao\nFROM Emprestimos e\nINNER JOIN Livros    l ON l.Id = e.LivroId\nINNER JOIN Moradores m ON m.Id = e.MoradorId\nWHERE l.Titulo LIKE '%Codice%'\n  AND e.DataDevolucao IS NULL;",
    epilogo:
      'Josué Abranches, o capitão da Estrela Afogada. Ele retirou o livro em 1º de março, duas semanas antes do primeiro desaparecimento. Só que um capitão de pesqueiro não sabe ler latim. Alguém está ensinando a ele.',
  },
  {
    id: 8,
    titulo: 'Os Que Recusaram a Agulha',
    cena: 'vila',
    historia: [
      'Você finalmente encontra o Dr. Marangoni. Ele está encharcado e treme: "Em fevereiro vacinei a vila inteira contra o tifo. Alguns se recusaram. Gritaram que nada podia furar a pele deles."',
      '"Eu vi, investigador. Atrás das orelhas eles têm... fendas. Como guelras."',
    ],
    conceito: {
      titulo: 'LEFT JOIN: encontrando o que falta',
      texto:
        'O <b>INNER JOIN</b> só devolve linhas que existem nas duas tabelas. O <b>LEFT JOIN</b> devolve <i>todas</i> as linhas da tabela da esquerda, e quando não existe par à direita as colunas dela vêm como NULL.<br>Juntando isso com <code>WHERE direita.Id IS NULL</code> você acha os registros "órfãos", ou seja, o que <i>não</i> tem correspondência.',
      exemplo:
        '-- livros que nunca foram emprestados\nSELECT l.Titulo\nFROM Livros l\nLEFT JOIN Emprestimos e ON e.LivroId = l.Id\nWHERE e.Id IS NULL;',
    },
    pergunta: 'Quantos moradores NÃO têm registro na tabela Vacinacao?',
    dica: 'Moradores LEFT JOIN Vacinacao ON Vacinacao.MoradorId = Moradores.Id, filtrando onde Vacinacao.Id IS NULL. Depois conte as linhas.',
    respostas: ['4', 'quatro'],
    solucao:
      'SELECT m.Nome, m.Profissao, m.DataNascimento\nFROM Moradores m\nLEFT JOIN Vacinacao v ON v.MoradorId = m.Id\nWHERE v.Id IS NULL;',
    epilogo:
      'Quatro. O capitão Josué Abranches, a peixeira Madalena Coutinho, o marinheiro Bento Salgado e o Juiz de Paz Otaviano Rezende. Três deles moram no Porto Velho. O quarto mora no alto da colina, de onde se vê o mar inteiro.',
  },
  {
    id: 9,
    titulo: 'O Sumo-Sacerdote',
    cena: 'mansao',
    historia: [
      'Marangoni lembra de uma coisa: "Nos cultos antigos quem conduz o rito é o mais velho dos marcados. Foi o que li no Cultos Esquecidos do Litoral."',
      'Descubra quem é o mais velho dos não vacinados. Cuidado: o morador mais velho da vila não é, necessariamente, um deles.',
    ],
    conceito: {
      titulo: 'Subconsultas (IN / NOT IN / EXISTS)',
      texto:
        'Uma <b>subconsulta</b> é um SELECT dentro de outro. Com <b>IN</b> / <b>NOT IN</b> você testa se um valor está (ou não) numa lista que a subconsulta devolve. <b>NOT EXISTS</b> faz o mesmo de forma correlacionada e lida melhor com NULLs.',
      exemplo:
        '-- moradores que já retiraram algum livro\nSELECT Nome\nFROM Moradores\nWHERE Id IN (SELECT MoradorId FROM Emprestimos);',
    },
    pergunta: 'Quem é o morador mais velho entre os que NÃO foram vacinados?',
    dica: 'WHERE Id NOT IN (SELECT MoradorId FROM Vacinacao), depois ORDER BY DataNascimento (a mais antiga primeiro) e TOP 1.',
    respostas: ['Otaviano Rezende', 'Otaviano', 'Rezende'],
    solucao:
      'SELECT TOP 1 m.Nome, m.Profissao, m.DataNascimento\nFROM Moradores m\nWHERE NOT EXISTS (\n    SELECT 1 FROM Vacinacao v WHERE v.MoradorId = m.Id\n)\nORDER BY m.DataNascimento;',
    epilogo:
      'Otaviano Rezende, Juiz de Paz, nascido em 1858. Foi ele quem assinou o telegrama: "A maré obedece. Os intervalos se encurtam como prometido." Você sabe quem é. Falta descobrir quando.',
  },
  {
    id: 10,
    titulo: 'A Contagem Regressiva',
    cena: 'ritual',
    historia: [
      '"Estão contando os dias e o número de dias diminui", escreveu Tobias. "Os intervalos se encurtam como prometido", telegrafou Rezende.',
      'Calcule quantos dias se passaram entre cada desaparecimento e o anterior. Se existe um padrão, ele aponta para a data do ritual final, a noite em que as portas se abrem.',
    ],
    conceito: {
      titulo: 'CTE, funções de janela (LAG) e DATEDIFF',
      texto:
        'Uma <b>CTE</b> (<code>WITH nome AS (...)</code>) é uma consulta com nome que você usa logo em seguida, como se fosse uma tabela temporária.<br><b>LAG(coluna) OVER (ORDER BY ...)</b> pega o valor da linha <i>anterior</i> sem precisar de JOIN. <b>LEAD</b> pega o da próxima.<br><b>DATEDIFF(DAY, inicio, fim)</b> conta os dias entre duas datas e <b>DATEADD(DAY, n, data)</b> soma dias.',
      exemplo:
        'WITH Saidas AS (\n  SELECT Embarcacao, DataHoraSaida,\n         LAG(DataHoraSaida) OVER (PARTITION BY Embarcacao\n                                  ORDER BY DataHoraSaida) AS Anterior\n  FROM DiarioDeBordo\n)\nSELECT *, DATEDIFF(DAY, Anterior, DataHoraSaida) AS Dias\nFROM Saidas;',
    },
    pergunta: 'Em que data acontecerá o ritual final? (AAAA-MM-DD)',
    dica: 'Use LAG(DataDesaparecimento) OVER (ORDER BY DataDesaparecimento) e DATEDIFF para ver os intervalos: 64, 32, 16... Qual seria o próximo? Some esse número à última data com DATEADD.',
    respostas: ['19270719', '19071927', '19 de julho de 1927', '19 julho 1927'],
    solucao:
      'WITH Intervalos AS (\n  SELECT DataDesaparecimento,\n         DATEDIFF(DAY,\n                  LAG(DataDesaparecimento) OVER (ORDER BY DataDesaparecimento),\n                  DataDesaparecimento) AS Dias\n  FROM Desaparecimentos\n)\nSELECT TOP 1 DataDesaparecimento, Dias,\n       DATEADD(DAY, Dias / 2, DataDesaparecimento) AS ProximoRitual\nFROM Intervalos\nORDER BY DataDesaparecimento DESC;',
    epilogo:
      '64, 32, 16, 8, 4, 2... e depois 1. O ritual é em 19 de julho de 1927, AMANHÃ.\n\nVocê e o Dr. Marangoni chegam ao Recife Negro antes da maré baixa, com lampiões, sal e as páginas que arrancaram do Códice. Rezende já está lá, de braços abertos para o mar, e algo enorme se mexe sob a água, maior que a vila inteira.\n\nVocê lê de trás para frente as palavras que ele canta, como ensinava a nota de Ignatius Vael na margem. O mar recua com um uivo. As luzes sob a água se apagam, uma por uma.\n\nAo amanhecer o Recife Negro está submerso, e Otaviano Rezende nunca mais foi visto. Os arquivos de Pedra Negra ganham uma última linha, que ninguém além de você vai consultar.\n\n— FIM —',
  },
];

module.exports = {
  id: 1,
  titulo: 'Os Arquivos de Pedra Negra',
  local: 'Pedra Negra, Bahia',
  ano: 1927,
  dificuldade: 1,
  banco: 'PedraNegra',
  resumo: 'Pessoas somem numa vila de pescadores. Os arquivos da cidade guardam a verdade.',
  topicos: 'SELECT · WHERE · ORDER BY · LIKE · GROUP BY · HAVING · JOIN · subconsultas · CTE · LAG',
  musica: 'investigacao',
  prologoMusica: 'prologo',
  fimCena: 'fim',
  fimTitulo: 'O PORTAL SE FECHOU',
  fimResumo: 'Você dominou SELECT, WHERE, ORDER BY, LIKE, GROUP BY, HAVING, JOINs, subconsultas, CTEs e funções de janela.',
  prologo: [
    { cena: 'escritorio', texto: 'Rio de Janeiro, 16 de julho de 1927. Instituto de Estudos Ocultos.' },
    { cena: 'escritorio', texto: 'Faz três noites que chove sem parar. Você é o único que ainda trabalha no arquivo, catalogando relatos que ninguém mais quer ler: luzes no mar, cantos sem dono, gente que nunca voltou para casa.' },
    { cena: 'escritorio', sfx: 'knock', texto: 'Pouco depois da meia-noite, alguém bate à porta. É um mensageiro encharcado, trazendo um telegrama urgente da Bahia.' },
    {
      cena: 'escritorio', dim: true,
      documento: { cabecalho: 'REPARTIÇÃO GERAL DOS TELÉGRAPHOS', sub: 'TELEGRAMMA · URGENTE', som: 'morse',
        texto: 'PEDRA NEGRA BA 15 JUL 1927\n\nVENHA COM URGENCIA PT CINCO JA SE FORAM PT PROCURE O FAROLEIRO PT ELE VIU AS LUZES SOB A AGUA\n\n[ assinatura borrada pela chuva ]' },
      texto: 'A tinta da assinatura escorreu com a chuva. Só dá para ler o nome da vila.',
    },
    { cena: 'trem', sfx: 'whoosh', texto: 'Dois dias de trem pelo litoral. Do outro lado da janela o mar acompanha a viagem, escuro e paciente.' },
    { cena: 'trem', texto: 'Numa das paradas, uma senhora vê o nome no seu bilhete e faz o sinal da cruz: "Pedra Negra? Lá o mar tem memória, moço. E tem fome."' },
    { cena: 'chegada', sfx: 'whoosh', texto: '18 de julho, seis da tarde. Do alto da serra você vê a vila: casas agarradas às pedras, um farol, e uma mancha negra no mar que a maré ainda não cobriu.' },
    { cena: 'chegada', texto: 'Você ainda não sabe, mas tem só um dia.' },
    { cena: 'titulo', titulo: true, sfx: 'chapter', texto: 'Aperte Enter para começar a investigação.' },
  ],
  capitulos,
};