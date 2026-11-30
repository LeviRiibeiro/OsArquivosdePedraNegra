/* =====================================================================
   CASO 2: O SANATÓRIO DE VALE CINZENTO (1929)
   Recria do zero o banco ValeCinzento.  ->  npm run setup
   ===================================================================== */
SET NOCOUNT ON;
USE master;
GO
IF DB_ID(N'ValeCinzento') IS NOT NULL
BEGIN
    ALTER DATABASE ValeCinzento SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE ValeCinzento;
END
GO
CREATE DATABASE ValeCinzento COLLATE Latin1_General_CI_AI;
GO
USE ValeCinzento;
GO

/* ---------------------------------------------------------------- */
CREATE TABLE Quartos (
    Id     INT          PRIMARY KEY,
    Ala    NVARCHAR(10) NOT NULL,   -- Leste | Oeste | Norte
    Numero INT          NOT NULL,
    Andar  INT          NOT NULL
);
INSERT INTO Quartos VALUES
 ( 1, N'Leste', 101, 1), ( 2, N'Leste', 102, 1), ( 3, N'Leste', 103, 1),
 ( 4, N'Leste', 104, 1), ( 5, N'Leste', 105, 1), ( 6, N'Leste', 106, 1),
 ( 7, N'Oeste', 201, 2), ( 8, N'Oeste', 202, 2), ( 9, N'Oeste', 203, 2),
 (10, N'Oeste', 204, 2), (11, N'Oeste', 205, 2), (12, N'Oeste', 206, 2),
 (13, N'Norte', 301, 3), (14, N'Norte', 302, 3), (15, N'Norte', 303, 3), (16, N'Norte', 304, 3);

/* ---------------------------------------------------------------- */
CREATE TABLE Funcionarios (
    Id             INT           PRIMARY KEY,
    Nome           NVARCHAR(80)  NOT NULL,
    Cargo          NVARCHAR(40)  NOT NULL,
    DataNascimento DATE          NOT NULL,
    CidadeOrigem   NVARCHAR(60)  NOT NULL,
    DataAdmissao   DATE          NOT NULL,
    SupervisorId   INT           NULL REFERENCES Funcionarios(Id)
);
INSERT INTO Funcionarios VALUES
 ( 1, N'Helena Wendt',     N'Diretora',        '1880-02-14', N'Juiz de Fora, MG',   '1918-03-01', NULL),
 ( 2, N'Otto Brand',       N'Médico',          '1886-11-30', N'Blumenau, SC',       '1927-09-10', 1),
 ( 3, N'Raul Fontes',      N'Médico',          '1879-05-08', N'Ouro Preto, MG',     '1915-01-20', 1),
 ( 4, N'Lígia Saraiva',    N'Médica',          '1891-07-22', N'São Paulo, SP',      '1925-06-02', 1),
 ( 5, N'Celina Duarte',    N'Enfermeira',      '1883-06-11', N'Ilhéus, BA',         '1928-11-05', 2),
 ( 6, N'Ana Ribas',        N'Enfermeira',      '1895-01-17', N'Barbacena, MG',      '1922-04-11', 3),
 ( 7, N'Teresa Vilela',    N'Enfermeira',      '1890-10-03', N'Mariana, MG',        '1924-08-19', 4),
 ( 8, N'Sebastião Morais', N'Vigia noturno',   '1888-12-25', N'Salvador, BA',       '1928-12-01', 1),
 ( 9, N'Hugo Penteado',    N'Vigia noturno',   '1893-04-09', N'Barbacena, MG',      '1921-02-03', 1),
 (10, N'Damião Rocha',     N'Vigia noturno',   '1897-08-30', N'Lavras, MG',         '1926-05-15', 1),
 (11, N'Joaquim Prates',   N'Porteiro',        '1875-09-21', N'São João del-Rei, MG','1919-07-07', 1),
 (12, N'Zélia Campos',     N'Cozinheira',      '1884-03-03', N'Barbacena, MG',      '1920-10-10', 1);

/* Circular da polícia da Bahia, recebida pelo sanatório em setembro de 1929 */
CREATE TABLE Procurados (
    Id             INT           PRIMARY KEY,
    Nome           NVARCHAR(80)  NOT NULL,
    DataNascimento DATE          NOT NULL,
    CidadeNatal    NVARCHAR(60)  NOT NULL,
    Motivo         NVARCHAR(200) NOT NULL,
    SinaisParticulares NVARCHAR(200) NULL
);
INSERT INTO Procurados VALUES
 (1, N'Madalena Coutinho', '1883-06-11', N'Pedra Negra, BA', N'Seita do Recife Negro; desaparecimentos em Pedra Negra (1927)', N'Cicatrizes finas atrás das orelhas'),
 (2, N'Bento Salgado',     '1898-03-17', N'Pedra Negra, BA', N'Seita do Recife Negro; desaparecimentos em Pedra Negra (1927)', N'Pele sempre úmida'),
 (3, N'Joana Prates',      '1875-09-12', N'Cachoeira, BA',   N'Falsificação de documentos', NULL),
 (4, N'Ernesto Valle',     '1888-12-24', N'Salvador, BA',    N'Contrabando', N'Tatuagem de âncora no braço'),
 (5, N'Sílvio Amaral',     '1891-07-23', N'Feira de Santana, BA', N'Estelionato', NULL),
 (6, N'Josué Abranches',   '1875-01-30', N'Pedra Negra, BA', N'Seita do Recife Negro; dado como afogado, corpo nunca encontrado', NULL);

/* ---------------------------------------------------------------- */
CREATE TABLE Pacientes (
    Id             INT           PRIMARY KEY,
    Nome           NVARCHAR(80)  NOT NULL,
    DataNascimento DATE          NOT NULL,
    CidadeOrigem   NVARCHAR(60)  NOT NULL,
    QuartoId       INT           NOT NULL REFERENCES Quartos(Id),
    DataInternacao DATE          NOT NULL,
    Situacao       NVARCHAR(20)  NOT NULL   -- Internado | Alta | Óbito | Desaparecido
);
INSERT INTO Pacientes VALUES
 ( 1, N'Elias Marangoni',  '1880-09-21', N'Pedra Negra, BA',      1, '1929-03-02', N'Internado'),
 ( 2, N'Lúcia Quaresma',   '1882-01-09', N'Pedra Negra, BA',      2, '1929-03-02', N'Internado'),
 ( 3, N'Heitor Lacerda',   '1884-08-03', N'Pedra Negra, BA',      3, '1929-04-10', N'Internado'),
 ( 4, N'Dorotéia Gusmão',  '1899-05-12', N'Belo Horizonte, MG',   4, '1929-04-22', N'Desaparecido'),
 ( 5, N'Fausto Leme',      '1871-02-02', N'São João del-Rei, MG', 5, '1929-05-01', N'Óbito'),
 ( 6, N'Ivo Bastos',       '1902-06-30', N'Rio de Janeiro, RJ',   6, '1929-05-15', N'Internado'),
 ( 7, N'Clara Moniz',      '1891-02-27', N'Pedra Negra, BA',      2, '1929-06-03', N'Internado'),
 ( 8, N'Benedito Arruda',  '1877-04-18', N'Barbacena, MG',        7, '1928-08-09', N'Internado'),
 ( 9, N'Glória Paes',      '1890-12-01', N'Juiz de Fora, MG',     8, '1928-11-23', N'Internado'),
 (10, N'Nestor Viana',     '1868-06-06', N'Lavras, MG',           9, '1927-02-14', N'Internado'),
 (11, N'Maria Augusta Lins','1901-09-09', N'Ouro Preto, MG',      10, '1929-01-30', N'Alta'),
 (12, N'Severo Dutra',     '1885-03-15', N'Mariana, MG',         11, '1929-02-11', N'Internado'),
 (13, N'Olímpia Reis',     '1893-07-27', N'Barbacena, MG',       12, '1928-05-05', N'Internado'),
 (14, N'Jacinto Ferraz',   '1874-10-10', N'Diamantina, MG',      13, '1926-09-19', N'Internado'),
 (15, N'Rute Albuquerque', '1896-01-31', N'Recife, PE',          14, '1929-07-01', N'Internado'),
 (16, N'Pedro Malta',      '1889-11-11', N'São Paulo, SP',       15, '1929-04-04', N'Alta');

/* ---------------------------------------------------------------- */
CREATE TABLE Medicamentos (
    Id   INT          PRIMARY KEY,
    Nome NVARCHAR(60) NOT NULL,
    Tipo NVARCHAR(30) NOT NULL
);
INSERT INTO Medicamentos VALUES
 (1, N'Láudano',                    N'Sedativo'),
 (2, N'Brometo de Potássio',        N'Sedativo'),
 (3, N'Hidrato de Cloral',          N'Hipnótico'),
 (4, N'Tintura de Sargaço',         N'Experimental'),
 (5, N'Óleo de Fígado de Bacalhau', N'Tônico');

CREATE TABLE Prescricoes (
    Id            INT   IDENTITY PRIMARY KEY,
    PacienteId    INT   NOT NULL REFERENCES Pacientes(Id),
    MedicamentoId INT   NOT NULL REFERENCES Medicamentos(Id),
    MedicoId      INT   NOT NULL REFERENCES Funcionarios(Id),
    DataInicio    DATE  NOT NULL,
    DoseMg        INT   NOT NULL
);
INSERT INTO Prescricoes (PacienteId, MedicamentoId, MedicoId, DataInicio, DoseMg) VALUES
 -- Ala Leste: tudo assinado pelo Dr. Otto Brand
 (1, 1, 2, '1929-03-05', 20), (2, 1, 2, '1929-03-05', 20), (3, 2, 2, '1929-04-12', 30),
 (4, 3, 2, '1929-04-25', 15), (5, 1, 2, '1929-05-03', 25), (6, 2, 2, '1929-05-18', 30),
 (7, 5, 2, '1929-06-05', 10), (1, 3, 2, '1929-06-20', 15),
 -- a Tintura de Sargaço começa em 28 de julho
 (1, 4, 2, '1929-07-28', 10), (2, 4, 2, '1929-07-28', 10), (3, 4, 2, '1929-07-28', 10),
 (4, 4, 2, '1929-07-28', 15), (5, 4, 2, '1929-07-28', 20), (7, 4, 2, '1929-07-28', 10),
 (6, 4, 2, '1929-08-01', 10), (5, 4, 2, '1929-08-18', 50), (4, 4, 2, '1929-08-20', 30),
 (1, 4, 2, '1929-08-25', 20), (2, 4, 2, '1929-08-25', 25), (3, 4, 2, '1929-09-01', 60),
 (6, 4, 2, '1929-09-10', 25), (4, 4, 2, '1929-09-15', 45), (1, 4, 2, '1929-09-22', 35),
 (2, 4, 2, '1929-10-01', 30), (3, 4, 2, '1929-10-05', 15), (1, 4, 2, '1929-10-10', 25),
 -- outras alas
 ( 8, 1, 3, '1928-08-10', 20), ( 9, 2, 3, '1928-11-25', 30), (10, 3, 4, '1927-02-20', 15),
 (11, 1, 4, '1929-02-01', 15), (12, 2, 3, '1929-02-12', 30), (13, 5, 4, '1928-05-08', 10),
 (14, 1, 3, '1926-09-21', 25), (15, 2, 4, '1929-07-03', 30), (16, 3, 3, '1929-04-06', 15),
 ( 9, 1, 2, '1929-06-15', 20);

/* ---------------------------------------------------------------- */
CREATE TABLE MovimentosEstoque (
    Id             INT          IDENTITY PRIMARY KEY,
    MedicamentoId  INT          NOT NULL REFERENCES Medicamentos(Id),
    DataMovimento  DATE         NOT NULL,
    Tipo           NVARCHAR(10) NOT NULL,   -- Entrada | Saida
    Quantidade     INT          NOT NULL,   -- sempre positiva
    ResponsavelId  INT          NOT NULL REFERENCES Funcionarios(Id)
);
INSERT INTO MovimentosEstoque (MedicamentoId, DataMovimento, Tipo, Quantidade, ResponsavelId) VALUES
 (1, '1929-07-01', N'Entrada', 100, 1),
 (4, '1929-07-20', N'Entrada', 200, 2),
 (1, '1929-07-25', N'Saida',    40, 6),
 (4, '1929-07-28', N'Saida',    60, 5),
 (4, '1929-08-01', N'Saida',    10, 5),
 (1, '1929-08-02', N'Saida',    35, 7),
 (1, '1929-08-10', N'Saida',    30, 6),   -- láudano fica negativo aqui (só por falta de registro)
 (4, '1929-08-18', N'Saida',    50, 5),
 (4, '1929-08-20', N'Saida',    30, 5),
 (1, '1929-08-22', N'Entrada', 120, 1),
 (4, '1929-08-25', N'Saida',    45, 5),
 (4, '1929-09-01', N'Saida',    60, 5),   -- tintura fica negativa: alguém trouxe tintura de fora
 (4, '1929-09-05', N'Entrada', 100, 2),
 (4, '1929-09-10', N'Saida',    25, 5),
 (1, '1929-09-12', N'Saida',    40, 6),
 (4, '1929-09-15', N'Saida',    45, 5),
 (4, '1929-09-22', N'Saida',    35, 5),
 (4, '1929-10-01', N'Saida',    30, 5),
 (4, '1929-10-05', N'Saida',    15, 5),
 (4, '1929-10-10', N'Saida',    25, 5);

/* ---------------------------------------------------------------- */
CREATE TABLE Sonhos (
    Id          INT            IDENTITY PRIMARY KEY,
    PacienteId  INT            NOT NULL REFERENCES Pacientes(Id),
    DataRelato  DATE           NOT NULL,
    Relato      NVARCHAR(300)  NOT NULL
);

-- sonhos registrados pela terapeuta (gerados a partir de um plano mensal)
DECLARE @plano TABLE (Mes INT, Total INT, Cidade INT);
INSERT INTO @plano VALUES (5, 6, 1), (6, 6, 2), (7, 7, 3), (8, 7, 5), (9, 7, 6), (10, 5, 5);
DECLARE @cidade TABLE (n INT, t NVARCHAR(300));
INSERT INTO @cidade VALUES
 (0, N'Sonhei com uma cidade de torres tortas debaixo d''água.'),
 (1, N'Andava por uma cidade de pedra negra onde a chuva caía para cima.'),
 (2, N'Uma cidade inteira cantava meu nome, de olhos fechados.'),
 (3, N'Vi a cidade de novo. As escadas não terminavam nunca.'),
 (4, N'Na cidade submersa alguém dormia, e o sono dele era o meu.');
DECLARE @comum TABLE (n INT, t NVARCHAR(300));
INSERT INTO @comum VALUES
 (0, N'Sonhei com minha mãe na cozinha da fazenda.'),
 (1, N'Corria por um campo de milho e não chegava a lugar nenhum.'),
 (2, N'Não lembro do sonho, só de acordar com frio.'),
 (3, N'Sonhei que perdia os dentes, um por um.'),
 (4, N'Estava num baile e a música não parava.');
DECLARE @sonhadoresCidade TABLE (n INT, PacienteId INT);
INSERT INTO @sonhadoresCidade VALUES (0, 1), (1, 2), (2, 3), (3, 6), (4, 7);

;WITH nums AS (SELECT TOP 10 ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS k FROM sys.objects)
INSERT INTO Sonhos (PacienteId, DataRelato, Relato)
SELECT CASE WHEN n.k <= p.Cidade THEN sc.PacienteId ELSE 8 + (n.k * 3 + p.Mes) % 9 END,
       DATEFROMPARTS(1929, p.Mes, 1 + (n.k * 4 + p.Mes) % 27),
       CASE WHEN n.k <= p.Cidade THEN c.t ELSE cm.t END
FROM @plano p
JOIN nums n ON n.k <= p.Total
JOIN @cidade c ON c.n = (n.k + p.Mes) % 5
JOIN @comum cm ON cm.n = (n.k * 2 + p.Mes) % 5
JOIN @sonhadoresCidade sc ON sc.n = (n.k + p.Mes) % 5
ORDER BY p.Mes, n.k;

-- relatos que mencionam o portão
INSERT INTO Sonhos (PacienteId, DataRelato, Relato) VALUES
 (5, '1929-09-12', N'Um portão de pedra se abria na cidade afogada e alguém do outro lado me chamava.'),
 (4, '1929-10-09', N'Desci até o portão no fundo da cidade. Ele estava entreaberto.'),
 (1, '1929-10-12', N'Fiquei diante do portão da cidade. Do outro lado, alguém sabia meu nome.'),
 (6, '1929-10-13', N'Sonhei com um portão na cidade e uma enfermeira segurando a chave.');

/* ---------------------------------------------------------------- */
CREATE TABLE Cartas (
    Id            INT           PRIMARY KEY,
    PacienteId    INT           NOT NULL REFERENCES Pacientes(Id),
    Destinatario  NVARCHAR(80)  NOT NULL,
    DataEnvio     DATE          NOT NULL,
    Censurada     BIT           NOT NULL   -- 1 = retida pela direção
);
INSERT INTO Cartas VALUES
 (1, 1, N'Instituto de Estudos Ocultos, Rio de Janeiro', '1929-09-30', 0),
 (2, 4, N'Raimundo Gusmão (irmão)', '1929-08-14', 0),
 (3, 6, N'Lourdes Bastos (mãe)',     '1929-09-02', 1),
 (4, 4, N'Raimundo Gusmão (irmão)', '1929-09-20', 0),
 (5, 4, N'Raimundo Gusmão (irmão)', '1929-10-12', 1),
 (6, 2, N'Paróquia de Pedra Negra',  '1929-10-03', 1);

CREATE TABLE CartaLinhas (
    Id       INT            IDENTITY PRIMARY KEY,
    CartaId  INT            NOT NULL REFERENCES Cartas(Id),
    Linha    INT            NOT NULL,
    Texto    NVARCHAR(200)  NOT NULL
);
-- as linhas foram transcritas fora de ordem pela censura
INSERT INTO CartaLinhas (CartaId, Linha, Texto) VALUES
 (5, 6, N'Escondo esta carta da irmã Celina, que lê tudo.'),
 (2, 2, N'Os médicos dizem que estou melhorando.'),
 (5, 2, N'As enfermeiras são gentis, quase todas.'),
 (4, 3, N'Tenho sonhado com água. Muita água.'),
 (5, 8, N'Adeus, e reze por nós da Ala Leste.'),
 (5, 1, N'Meu querido irmão, aqui os dias são cinzentos e iguais.'),
 (2, 1, N'Querido Raimundo, escrevo do jardim.'),
 (5, 4, N'Ainda ouço o canto quando acordo.'),
 (4, 1, N'Raimundo, recebi seu pacote de goiabada.'),
 (5, 7, N'Não acredite se disserem que eu fugi.'),
 (2, 3, N'Mande lembranças à tia Zica.'),
 (5, 3, N'Durmo pouco. Quando durmo, desço por escadas molhadas.'),
 (4, 2, N'O Dr. Brand trocou meu remédio por uma tintura escura.'),
 (5, 5, N'Lembre-se de mim se eu não escrever mais.'),
 (4, 4, N'Ela tem gosto de mar.'),
 (1, 1, N'Meu amigo, os sonhos voltaram.'),
 (1, 2, N'Todos aqui na Ala Leste sonham com a mesma cidade, até quem nunca viu o mar.'),
 (1, 3, N'Venha. Traga seus arquivos.'),
 (3, 1, N'Mãe, me tire daqui.'),
 (3, 2, N'Tem alguém andando nos corredores de madrugada.'),
 (6, 1, N'Padre, reze pelo meu Raimundo.'),
 (6, 2, N'Ele me visita em sonho, todo molhado.');

/* ---------------------------------------------------------------- */
CREATE TABLE Rondas (
    Id        INT           IDENTITY PRIMARY KEY,
    VigiaId   INT           NOT NULL REFERENCES Funcionarios(Id),
    Ala       NVARCHAR(10)  NOT NULL,
    DataHora  DATETIME2(0)  NOT NULL
);
-- cada vigia registra uma ronda por hora, das 19h às 5h
;WITH horas AS (SELECT TOP 11 ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) - 1 AS h FROM sys.objects),
noites AS (SELECT CAST('1929-10-12T19:00:00' AS DATETIME2(0)) AS inicio
           UNION ALL SELECT '1929-10-13T19:00:00' UNION ALL SELECT '1929-10-14T19:00:00'),
vigias AS (SELECT 9 AS Id, N'Oeste' AS Ala, 0 AS offsetMin
           UNION ALL SELECT 10, N'Norte', 20
           UNION ALL SELECT 8,  N'Leste', 40)
INSERT INTO Rondas (VigiaId, Ala, DataHora)
SELECT v.Id, v.Ala, DATEADD(MINUTE, v.offsetMin, DATEADD(HOUR, h.h, n.inicio))
FROM noites n CROSS JOIN horas h CROSS JOIN vigias v
ORDER BY n.inicio, h.h, v.offsetMin;

-- noite de 13 para 14: Hugo cochilou (de 21h às 2h)
DELETE FROM Rondas WHERE VigiaId = 9 AND DataHora IN ('1929-10-13T22:00:00', '1929-10-13T23:00:00', '1929-10-14T00:00:00', '1929-10-14T01:00:00');
-- noite de 14 para 15 (Dorotéia some): Damião pula uma ronda, Sebastião some por horas
DELETE FROM Rondas WHERE VigiaId = 10 AND DataHora = '1929-10-14T23:20:00';
DELETE FROM Rondas WHERE VigiaId = 8  AND DataHora IN ('1929-10-15T01:40:00', '1929-10-15T02:40:00', '1929-10-15T03:40:00');
GO

/* ---------------------------------------------------------------- */
CREATE USER detetive WITHOUT LOGIN;
GRANT SELECT TO detetive;
GO
PRINT 'Banco ValeCinzento criado com sucesso.';
