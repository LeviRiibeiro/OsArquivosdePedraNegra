/* =====================================================================
   OS ARQUIVOS DE PEDRA NEGRA — banco de dados do jogo
   Cria (ou recria do zero) o banco PedraNegra com todos os registros
   da vila. Rodar com:  npm run setup
   ===================================================================== */
SET NOCOUNT ON;
USE master;
GO
IF DB_ID(N'PedraNegra') IS NOT NULL
BEGIN
    ALTER DATABASE PedraNegra SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE PedraNegra;
END
GO
-- CI_AI = não diferencia maiúsculas/minúsculas nem acentos ('mares' acha 'Marés')
CREATE DATABASE PedraNegra COLLATE Latin1_General_CI_AI;
GO
USE PedraNegra;
GO

/* ---------------------------------------------------------------- */
CREATE TABLE Moradores (
    Id             INT           PRIMARY KEY,
    Nome           NVARCHAR(80)  NOT NULL,
    Profissao      NVARCHAR(60)  NOT NULL,
    Endereco       NVARCHAR(100) NOT NULL,
    Bairro         NVARCHAR(40)  NOT NULL,
    DataNascimento DATE          NOT NULL
);

INSERT INTO Moradores VALUES
 ( 1, N'Tobias Feitosa',     N'Faroleiro',              N'Farol de Pedra Negra',      N'Ponta do Farol', '1872-04-02'),
 ( 2, N'Elias Marangoni',    N'Médico',                 N'Rua da Matriz, 12',         N'Centro',         '1880-09-21'),
 ( 3, N'Josué Abranches',    N'Capitão de pesqueiro',   N'Rua do Cais, 3',            N'Porto Velho',    '1875-01-30'),
 ( 4, N'Madalena Coutinho',  N'Peixeira',               N'Beco das Redes, 7',         N'Porto Velho',    '1883-06-11'),
 ( 5, N'Otaviano Rezende',   N'Juiz de Paz',            N'Solar dos Rezende',         N'Alto da Colina', '1858-12-05'),
 ( 6, N'Bento Salgado',      N'Marinheiro',             N'Rua do Cais, 9',            N'Porto Velho',    '1898-03-17'),
 ( 7, N'Benedita Aragão',    N'Parteira aposentada',    N'Rua das Lavadeiras, 2',     N'Centro',         '1846-07-08'),
 ( 8, N'Anselmo Varga',      N'Padre',                  N'Casa Paroquial',            N'Centro',         '1869-10-14'),
 ( 9, N'Clara Moniz',        N'Bibliotecária',          N'Rua da Biblioteca, 1',      N'Centro',         '1891-02-27'),
 (10, N'Heitor Lacerda',     N'Professor',              N'Rua das Acácias, 5',        N'Alto da Colina', '1884-08-03'),
 (11, N'Inês Prado',         N'Costureira',             N'Rua das Lavadeiras, 8',     N'Centro',         '1895-11-19'),
 (12, N'Raimundo Quaresma',  N'Pescador',               N'Beco das Redes, 2',         N'Porto Velho',    '1879-05-23'),
 (13, N'Lúcia Quaresma',     N'Lavadeira',              N'Beco das Redes, 2',         N'Porto Velho',    '1882-01-09'),
 (14, N'Firmino Batista',    N'Pescador',               N'Rua do Cais, 15',           N'Porto Velho',    '1890-07-30'),
 (15, N'Amélia Torres',      N'Estudante',              N'Rua das Acácias, 11',       N'Alto da Colina', '1909-03-04'),
 (16, N'Joaquim Neves',      N'Estivador',              N'Rua do Cais, 21',           N'Porto Velho',    '1887-12-12'),
 (17, N'Rosa Valadares',     N'Professora',             N'Rua da Matriz, 30',         N'Centro',         '1893-09-01'),
 (18, N'Severino Lago',      N'Pescador',               N'Beco das Redes, 11',        N'Porto Velho',    '1885-04-16'),
 (19, N'Augusto Penha',      N'Comerciante',            N'Armazém Penha, Rua da Matriz', N'Centro',      '1871-06-25'),
 (20, N'Celeste Penha',      N'Telegrafista',           N'Agência dos Correios',      N'Centro',         '1897-02-13'),
 (21, N'Mateus Diniz',       N'Capitão de pesqueiro',   N'Rua do Cais, 18',           N'Porto Velho',    '1878-10-07'),
 (22, N'Graça Fontoura',     N'Cozinheira',             N'Solar dos Rezende',         N'Alto da Colina', '1889-05-05'),
 (23, N'Vicente Amaral',     N'Delegado',               N'Delegacia, Praça Central',  N'Centro',         '1876-03-29'),
 (24, N'Olga Brandão',       N'Professora de piano',    N'Rua das Acácias, 2',        N'Alto da Colina', '1867-08-18');

/* ---------------------------------------------------------------- */
CREATE TABLE Telegramas (
    Id           INT            PRIMARY KEY,
    DataEnvio    DATE           NOT NULL,
    Remetente    NVARCHAR(80)   NOT NULL,
    Destinatario NVARCHAR(120)  NOT NULL,
    Mensagem     NVARCHAR(400)  NOT NULL
);

INSERT INTO Telegramas VALUES
 (1, '1927-06-02', N'Augusto Penha',    N'Companhia de Sal do Recôncavo',
     N'CARREGAMENTO DE SAL ATRASADO PT MAR AGITADO HA SEMANAS PT PESCADORES NAO QUEREM SAIR'),
 (2, '1927-06-20', N'Vicente Amaral',   N'Chefatura de Polícia, Salvador',
     N'TERCEIRO DESAPARECIMENTO DESDE MARCO PT SOLICITO REFORCOS PT POPULACAO FALA EM COISAS NA AGUA'),
 (3, '1927-07-05', N'Otaviano Rezende', N'Destinatário não identificado, posta-restante',
     N'A MARE OBEDECE PT OS INTERVALOS SE ENCURTAM COMO PROMETIDO PT LOGO AS PORTAS'),
 (4, '1927-07-15', N'Elias Marangoni',  N'Instituto de Estudos Ocultos, Rio de Janeiro',
     N'VENHA COM URGENCIA PT CINCO JA SE FORAM PT PROCURE O FAROLEIRO PT ELE VIU AS LUZES SOB A AGUA'),
 (5, '1927-07-16', N'Augusto Penha',    N'Distribuidora Atlântica',
     N'ENVIE MAIS QUEROSENE PT TODOS QUEREM LAMPIOES ACESOS A NOITE INTEIRA'),
 (6, '1927-07-17', N'Instituto de Estudos Ocultos', N'Elias Marangoni',
     N'INVESTIGADOR PARTE AMANHA NO TREM DAS SEIS PT MANTENHA OS ARQUIVOS EM SEGURANCA');

/* ---------------------------------------------------------------- */
CREATE TABLE Desaparecimentos (
    Id                  INT           PRIMARY KEY,
    MoradorId           INT           NOT NULL REFERENCES Moradores(Id),
    DataDesaparecimento DATE          NOT NULL,
    UltimoLocalVisto    NVARCHAR(60)  NOT NULL,
    Observacao          NVARCHAR(200) NULL
);

-- intervalos: 64, 32, 16, 8, 4, 2 dias...  (o próximo é 1)
INSERT INTO Desaparecimentos VALUES
 (1, 12, '1927-03-14', N'Recife Negro',          N'Barco encontrado vazio, redes cortadas por dentro'),
 (2, 14, '1927-05-17', N'Cais Velho',            N'Pegadas molhadas terminando na beira do cais'),
 (3, 15, '1927-06-18', N'Recife Negro',          N'Vizinhos ouviram um canto vindo do mar'),
 (4, 16, '1927-07-04', N'Gruta das Lamentações', N'Lampião encontrado aceso, ainda quente'),
 (5, 17, '1927-07-12', N'Recife Negro',          N'Deixou um caderno com símbolos que ninguém reconhece'),
 (6, 18, '1927-07-16', N'Cais Velho',            NULL),
 (7,  1, '1927-07-18', N'Farol de Pedra Negra',  N'A luz do farol apagou às 3h. Nunca tinha apagado antes');

/* ---------------------------------------------------------------- */
CREATE TABLE Livros (
    Id             INT            PRIMARY KEY,
    Titulo         NVARCHAR(120)  NOT NULL,
    Autor          NVARCHAR(80)   NOT NULL,
    Secao          NVARCHAR(20)   NOT NULL,   -- Geral | Referência | Restrita
    AnoPublicacao  INT            NULL
);

INSERT INTO Livros VALUES
 ( 1, N'Tábuas das Marés de 1927',             N'Capitania dos Portos', N'Referência', 1926),
 ( 2, N'Marés e Correntes do Atlântico Sul',   N'H. Bellamy',           N'Geral',      1911),
 ( 3, N'O Códice das Marés Negras',            N'Ignatius Vael',        N'Restrita',   1661),
 ( 4, N'Sermões para Tempos Sombrios',         N'Anselmo Varga',        N'Geral',      1920),
 ( 5, N'Cultos Esquecidos do Litoral',         N'Ana Siqueira',         N'Restrita',   1898),
 ( 6, N'Cantos da Cidade Afundada',            N'Autor desconhecido',   N'Restrita',   NULL),
 ( 7, N'Manual do Pescador Prudente',          N'J. Albuquerque',       N'Geral',      1903),
 ( 8, N'Anatomia dos Peixes Abissais',         N'R. Lindqvist',         N'Geral',      1919),
 ( 9, N'Lendas das Marés do Nordeste',         N'Câmara Cascudo Filho', N'Geral',      1922),
 (10, N'Herbário Costeiro',                    N'Olga Brandão',         N'Geral',      1915);

/* ---------------------------------------------------------------- */
CREATE TABLE Emprestimos (
    Id             INT   PRIMARY KEY,
    LivroId        INT   NOT NULL REFERENCES Livros(Id),
    MoradorId      INT   NOT NULL REFERENCES Moradores(Id),
    DataRetirada   DATE  NOT NULL,
    DataDevolucao  DATE  NULL         -- NULL = ainda não devolvido
);

INSERT INTO Emprestimos VALUES
 ( 1,  3, 10, '1927-01-10', '1927-01-12'),
 ( 2,  2, 21, '1927-01-15', '1927-02-01'),
 ( 3,  3,  8, '1927-02-03', '1927-02-04'),
 ( 4,  9, 15, '1927-02-10', '1927-03-01'),
 ( 5,  3,  3, '1927-03-01', NULL),
 ( 6,  7, 11, '1927-03-20', NULL),
 ( 7,  5, 10, '1927-04-02', NULL),
 ( 8,  4, 24, '1927-04-18', '1927-05-02'),
 ( 9,  1,  1, '1927-05-01', '1927-06-30'),
 (10,  8, 17, '1927-06-05', NULL),
 (11,  6,  5, '1927-06-22', '1927-06-23'),
 (12, 10,  7, '1927-07-01', NULL);

/* ---------------------------------------------------------------- */
CREATE TABLE DiarioDeBordo (
    Id              INT           PRIMARY KEY,
    Embarcacao      NVARCHAR(40)  NOT NULL,
    Capitao         NVARCHAR(80)  NOT NULL,
    DataHoraSaida   DATETIME2(0)  NOT NULL,
    DataHoraRetorno DATETIME2(0)  NULL,
    Destino         NVARCHAR(60)  NOT NULL
);

INSERT INTO DiarioDeBordo VALUES
 ( 1, N'Santa Luzia',     N'Mateus Diniz',      '1927-05-10 05:30', '1927-05-10 16:00', N'Pesca costeira'),
 ( 2, N'Estrela Afogada', N'Josué Abranches',   '1927-05-12 06:00', '1927-05-12 15:30', N'Pesca costeira'),
 ( 3, N'Gaivota',         N'Severino Lago',     '1927-05-20 05:45', '1927-05-20 14:00', N'Pesca costeira'),
 ( 4, N'Santa Luzia',     N'Mateus Diniz',      '1927-06-05 03:10', '1927-06-05 12:40', N'Alto-mar'),
 ( 5, N'Boa Esperança',   N'Bento Salgado',     '1927-06-08 07:00', '1927-06-09 18:00', N'Salvador'),
 ( 6, N'Santa Luzia',     N'Mateus Diniz',      '1927-06-12 05:15', '1927-06-12 17:10', N'Pesca costeira'),
 ( 7, N'Gaivota',         N'Severino Lago',     '1927-06-14 23:30', '1927-06-15 06:00', N'Pesca de lula'),
 ( 8, N'Estrela Afogada', N'Josué Abranches',   '1927-06-18 01:40', '1927-06-18 05:10', N'Recife Negro'),
 ( 9, N'Santa Luzia',     N'Mateus Diniz',      '1927-06-25 06:20', '1927-06-25 15:00', N'Pesca costeira'),
 (10, N'Boa Esperança',   N'Bento Salgado',     '1927-06-28 04:20', '1927-06-28 13:00', N'Pesca costeira'),
 (11, N'Santa Luzia',     N'Mateus Diniz',      '1927-07-01 02:00', '1927-07-01 11:30', N'Alto-mar'),
 (12, N'Estrela Afogada', N'Josué Abranches',   '1927-07-04 02:15', '1927-07-04 05:50', N'Recife Negro'),
 (13, N'Gaivota',         N'Severino Lago',     '1927-07-06 05:00', '1927-07-06 13:20', N'Pesca costeira'),
 (14, N'Santa Luzia',     N'Mateus Diniz',      '1927-07-08 05:40', '1927-07-08 16:30', N'Pesca costeira'),
 (15, N'Estrela Afogada', N'Josué Abranches',   '1927-07-09 06:30', '1927-07-09 14:00', N'Pesca costeira'),
 (16, N'Estrela Afogada', N'Josué Abranches',   '1927-07-12 00:50', '1927-07-12 04:30', N'Recife Negro'),
 (17, N'Boa Esperança',   N'Bento Salgado',     '1927-07-14 08:00', '1927-07-14 17:45', N'Pesca costeira'),
 (18, N'Estrela Afogada', N'Josué Abranches',   '1927-07-16 03:30', '1927-07-16 06:15', N'Recife Negro'),
 (19, N'Santa Luzia',     N'Mateus Diniz',      '1927-07-17 05:10', NULL,               N'Pesca costeira');

/* ---------------------------------------------------------------- */
CREATE TABLE Vacinacao (
    Id             INT           PRIMARY KEY,
    MoradorId      INT           NOT NULL REFERENCES Moradores(Id),
    DataAplicacao  DATE          NOT NULL,
    Medico         NVARCHAR(80)  NOT NULL
);

-- Campanha contra a febre tifoide, fev/1927. Quem recusou a agulha... recusou por um motivo.
INSERT INTO Vacinacao (Id, MoradorId, DataAplicacao, Medico)
SELECT ROW_NUMBER() OVER (ORDER BY m.Id),
       m.Id,
       DATEADD(DAY, m.Id % 9, '1927-02-01'),
       N'Elias Marangoni'
FROM Moradores m
WHERE m.Id NOT IN (3, 4, 5, 6);
GO

/* ---------------------------------------------------------------- */
/* Usuário do jogo: só pode LER. As consultas do jogador rodam como ele. */
CREATE USER detetive WITHOUT LOGIN;
GRANT SELECT TO detetive;
GO

PRINT 'Banco PedraNegra criado com sucesso.';
