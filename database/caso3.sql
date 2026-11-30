/* =====================================================================
   CASO 3: O SILÊNCIO DA EXPEDIÇÃO ARAPUÃ (1931)
   Recria do zero o banco Arapua.  ->  npm run setup
   ===================================================================== */
SET NOCOUNT ON;
USE master;
GO
IF DB_ID(N'Arapua') IS NOT NULL
BEGIN
    ALTER DATABASE Arapua SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE Arapua;
END
GO
CREATE DATABASE Arapua COLLATE Latin1_General_CI_AI;
GO
USE Arapua;
GO

/* ---------------------------------------------------------------- */
CREATE TABLE Membros (
    Id             INT           PRIMARY KEY,
    Nome           NVARCHAR(80)  NOT NULL,
    Funcao         NVARCHAR(40)  NOT NULL,
    SuperiorId     INT           NULL REFERENCES Membros(Id),
    Nacionalidade  NVARCHAR(30)  NOT NULL
);
INSERT INTO Membros VALUES
 ( 1, N'Aurélio Bastos',     N'Coronel, líder da expedição', NULL, N'Brasileira'),
 (12, N'Madalena Coutinho',  N'Cozinheira',                  NULL, N'Brasileira'),
 ( 2, N'Beatriz Montenegro', N'Geóloga',                     1,    N'Brasileira'),
 ( 3, N'Anselmo Ruiz',       N'Médico',                      1,    N'Espanhola'),
 ( 4, N'Caetano Freire',     N'Chefe dos carregadores',      1,    N'Brasileira'),
 ( 5, N'Ilse Bauer',         N'Cartógrafa',                  2,    N'Alemã'),
 ( 6, N'Joel Prates',        N'Fotógrafo',                   2,    N'Brasileira'),
 ( 7, N'Raimundo Tavares',   N'Carregador',                  4,    N'Brasileira'),
 ( 8, N'Otávio Lins',        N'Carregador',                  4,    N'Brasileira'),
 ( 9, N'Benício Souza',      N'Barqueiro',                   4,    N'Brasileira'),
 (13, N'Bento Salgado',      N'Ajudante de cozinha',         12,   N'Brasileira'),
 (14, N'Nestor Gama',        N'Mateiro',                     13,   N'Brasileira'),
 (10, N'Tomás Vidal',        N'Operador de rádio',           14,   N'Portuguesa'),
 (11, N'Lauro Pinheiro',     N'Auxiliar de rádio',           10,   N'Brasileira');

/* ---------------------------------------------------------------- */
CREATE TABLE Acampamentos (
    Id            INT            PRIMARY KEY,
    Nome          NVARCHAR(40)   NOT NULL,
    Latitude      DECIMAL(8, 4)  NOT NULL,
    Longitude     DECIMAL(8, 4)  NOT NULL,
    DataMontagem  DATE           NOT NULL
);
INSERT INTO Acampamentos VALUES
 (1, N'Base Arapuã',        -1.2000, -61.9000, '1931-01-20'),
 (2, N'Igarapé Torto',      -1.0500, -62.0500, '1931-02-05'),
 (3, N'Pedral dos Macacos', -0.9800, -62.2000, '1931-02-16'),
 (4, N'Clareira dos Ecos',  -0.9000, -62.0500, '1931-02-23'),
 (5, N'Lago Escuro',        -0.8500, -62.3000, '1931-02-27'),
 (6, N'Poço Sem Fundo',     -0.8800, -62.1800, '1931-03-02'),
 (7, N'Cidade de Pedra',    -0.7000, -62.2500, '1931-03-05');

/* Trilhas abertas a facão: só de ida, da origem para o destino */
CREATE TABLE Trilhas (
    OrigemId    INT  NOT NULL REFERENCES Acampamentos(Id),
    DestinoId   INT  NOT NULL REFERENCES Acampamentos(Id),
    DistanciaKm INT  NOT NULL,
    PRIMARY KEY (OrigemId, DestinoId)
);
INSERT INTO Trilhas VALUES
 (1, 2, 12), (1, 3, 30), (2, 3, 9), (2, 4, 15), (3, 5, 14), (3, 6, 11),
 (4, 6, 7), (4, 7, 26), (5, 7, 11), (6, 7, 13), (6, 5, 4);

/* Quem esteve em cada acampamento */
CREATE TABLE Presencas (
    MembroId      INT  NOT NULL REFERENCES Membros(Id),
    AcampamentoId INT  NOT NULL REFERENCES Acampamentos(Id),
    PRIMARY KEY (MembroId, AcampamentoId)
);
INSERT INTO Presencas (MembroId, AcampamentoId)
SELECT Id, 1 FROM Membros;
INSERT INTO Presencas VALUES
 (1,2),(2,2),(3,2),(4,2),(5,2),(6,2),(7,2),(8,2),(9,2),(10,2),(11,2),(12,2),(13,2),(14,2),
 (1,3),(2,3),(3,3),(5,3),(6,3),(7,3),(8,3),(12,3),(14,3),
 (1,4),(2,4),(5,4),(6,4),(9,4),(13,4),(14,4),
 (3,5),(9,5),(10,5),(12,5),(13,5),(14,5),
 (2,6),(10,6),(11,6),(12,6),(13,6),(14,6),
 (10,7),(12,7),(13,7),(14,7);

CREATE TABLE Ocorrencias (
    Id             INT            PRIMARY KEY,
    AcampamentoId  INT            NOT NULL REFERENCES Acampamentos(Id),
    MembroId       INT            NOT NULL REFERENCES Membros(Id),
    Data           DATE           NOT NULL,
    Tipo           NVARCHAR(20)   NOT NULL,
    Descricao      NVARCHAR(200)  NOT NULL
);
INSERT INTO Ocorrencias VALUES
 (1, 2, 8,  '1931-02-09', N'Ferimento',     N'Picada de cobra. Tratado pelo Dr. Ruiz.'),
 (2, 3, 7,  '1931-02-20', N'Desaparecimento', N'Saiu para buscar água à noite. Rede encontrada vazia e molhada.'),
 (3, 4, 5,  '1931-02-26', N'Desaparecimento', N'Sumiu durante o nevoeiro. A bússola dela foi achada girando sem parar.'),
 (4, 4, 6,  '1931-02-25', N'Ferimento',     N'Queimadura na mão ao revelar fotografias. Disse que as chapas "estavam quentes".'),
 (5, 5, 3,  '1931-03-01', N'Desaparecimento', N'Deixou o estojo médico aberto à beira do lago.');

/* ---------------------------------------------------------------- */
CREATE TABLE Transmissoes (
    Id             INT            PRIMARY KEY,
    DataHora       DATETIME2(0)   NOT NULL,
    AcampamentoId  INT            NOT NULL REFERENCES Acampamentos(Id),
    OperadorId     INT            NOT NULL REFERENCES Membros(Id),
    FrequenciaKHz  DECIMAL(7, 3)  NOT NULL,
    Mensagem       NVARCHAR(300)  NOT NULL
);
INSERT INTO Transmissoes VALUES
 ( 1, '1931-01-21T18:00:00', 1, 10, 7200, N'Base montada. Moral alto. Chuva forte.'),
 ( 2, '1931-02-05T18:10:00', 2, 10, 7200, N'Chegamos ao Igarapé Torto. Otávio picado por cobra.'),
 ( 3, '1931-02-10T19:00:00', 2,  5, 7200, N'Ilse aqui. Mapas revisados. O rio não corre para onde deveria.'),
 ( 4, '1931-02-16T18:30:00', 3,  1, 7200, N'Coronel falando. Pedral alcançado. Encontramos pedras negras lisas como vidro.'),
 ( 5, '1931-02-18T03:33:00', 3, 11, 3333, N'... ele sonha ... ele sonha ...'),
 ( 6, '1931-02-20T18:00:00', 3, 10, 7200, N'Raimundo Tavares desaparecido. Buscas sem resultado.'),
 ( 7, '1931-02-22T19:15:00', 4,  5, 7200, N'Ilse. Clareira dos Ecos. A bússola enlouqueceu. Tudo aponta para o norte-oeste.'),
 ( 8, '1931-02-23T18:00:00', 4,  2, 7200, N'Beatriz. As rochas têm veios que brilham no escuro. Amostras coletadas.'),
 ( 9, '1931-02-26T20:00:00', 4, 10, 7200, N'Ilse Bauer desaparecida no nevoeiro. Coronel ordena seguir viagem.'),
 (10, '1931-02-27T18:40:00', 5,  3, 7200, N'Dr. Ruiz. Febre em metade do grupo. Pedimos remédios na próxima remessa.'),
 (11, '1931-02-28T03:33:00', 5, 11, 3333, N'... as portas ... as portas ...'),
 (12, '1931-03-01T18:00:00', 5, 10, 7200, N'Dr. Ruiz desaparecido. O Coronel ficou para trás com os feridos.'),
 (13, '1931-03-02T19:00:00', 6,  2, 7200, N'Beatriz. O poço não tem fundo. Jogamos uma pedra e ela nunca bateu.'),
 (14, '1931-03-03T03:33:00', 6, 10, 3333, N'A cozinheira manda dizer: falta pouco.'),
 (15, '1931-03-05T18:20:00', 7, 10, 7200, N'Cidade de Pedra à vista. Não foi construída por mãos humanas.'),
 (16, '1931-03-06T03:33:00', 7,  5, 3333, N'Eles cantam aqui embaixo. Venham. Está tão quente.'),
 (17, '1931-03-07T22:00:00', 7, 11, 7200, N'Lauro. Tomás não responde. Vou tentar voltar ao poço.'),
 (18, '1931-03-09T03:33:00', 7, 10, 3333, N'Base, base... ela está chegando. Ele acorda quando...');

/* ---------------------------------------------------------------- */
CREATE TABLE Inventarios (
    Id             INT            PRIMARY KEY,
    AcampamentoId  INT            NOT NULL REFERENCES Acampamentos(Id),
    DataRegistro   DATE           NOT NULL,
    Dados          NVARCHAR(MAX)  NOT NULL   -- JSON
);
INSERT INTO Inventarios VALUES
 (1, 1, '1931-01-20', N'{"responsavel":"Caetano Freire","agua_litros":400,"itens":[{"nome":"Lampião","qtd":12},{"nome":"Querosene","qtd":60},{"nome":"Rifle","qtd":8},{"nome":"Rádio","qtd":1}],"observacao":"Tudo em ordem."}'),
 (2, 2, '1931-02-05', N'{"responsavel":"Caetano Freire","agua_litros":310,"itens":[{"nome":"Lampião","qtd":11},{"nome":"Querosene","qtd":48},{"nome":"Corda","qtd":6}],"observacao":"Nenhuma pedra negra encontrada até agora, para desgosto da Sra. Coutinho."}'),
 (3, 3, '1931-02-18', N'{"responsavel":"Caetano Freire","agua_litros":250,"itens":[{"nome":"Lampião","qtd":10},{"nome":"Pedra de amolar","qtd":2},{"nome":"Pedra negra","qtd":1},{"nome":"Querosene","qtd":40}],"observacao":"Amostra guardada pela cozinheira."}'),
 (4, 4, '1931-02-24', N'{"responsavel":"Beatriz Montenegro","agua_litros":180,"itens":[{"nome":"Lampião","qtd":8},{"nome":"Pedra negra","qtd":3},{"nome":"Querosene","qtd":31}],"observacao":"Carregadores se recusam a tocar nas amostras."}'),
 (5, 5, '1931-02-28', N'{"responsavel":"Beatriz Montenegro","agua_litros":120,"itens":[{"nome":"Lampião","qtd":6},{"nome":"Pedra negra","qtd":7},{"nome":"Querosene","qtd":22}],"observacao":"Febre geral."}'),
 (6, 6, '1931-03-03', N'{"responsavel":"Madalena Coutinho","agua_litros":90,"itens":[{"nome":"Pedra negra","qtd":12},{"nome":"Lampião","qtd":4}],"observacao":"As pedras estão quentes."}');

/* ---------------------------------------------------------------- */
/* Magnetômetro do Lago Escuro: uma leitura a cada 10 minutos em 2/3/1931 */
CREATE TABLE Leituras (
    Id           INT            IDENTITY PRIMARY KEY,
    DataHora     DATETIME2(0)   NOT NULL,
    Microtesla   DECIMAL(6, 1)  NOT NULL
);
;WITH n AS (SELECT TOP 144 ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) - 1 AS k FROM sys.objects a CROSS JOIN sys.objects b)
INSERT INTO Leituras (DataHora, Microtesla)
SELECT DATEADD(MINUTE, 10 * k, CAST('1931-03-02T00:00:00' AS DATETIME2(0))), 35 + (k * 37) % 23
FROM n ORDER BY k;

-- períodos de anomalia (> 80 µT)
UPDATE Leituras SET Microtesla = 85 + Id % 10
WHERE DataHora BETWEEN '1931-03-02T02:00:00' AND '1931-03-02T02:40:00'
   OR DataHora BETWEEN '1931-03-02T09:10:00' AND '1931-03-02T11:40:00'
   OR DataHora BETWEEN '1931-03-02T19:40:00' AND '1931-03-02T20:30:00'
   OR DataHora BETWEEN '1931-03-02T20:50:00' AND '1931-03-02T21:40:00';

/* ---------------------------------------------------------------- */
/* Glifos copiados por Beatriz Montenegro e a tabela de tradução de Ilse Bauer */
CREATE TABLE Glifos (
    Codigo  INT          PRIMARY KEY,
    Forma   NVARCHAR(30) NOT NULL,
    Letra   NCHAR(1)     NOT NULL
);
INSERT INTO Glifos VALUES
 ( 0, N'(espaço)', N' '), ( 2, N'serpente', N'S'), ( 3, N'olho fechado', N'D'), ( 4, N'onda dupla', N'N'),
 ( 5, N'tridente', N'B'), ( 6, N'espiral', N'R'), ( 7, N'triângulo', N'A'), ( 8, N'chave', N'P'),
 ( 9, N'lua', N'L'), (11, N'gancho', N'Q'), (12, N'meia-lua', N'C'), (13, N'cruz', N'T'),
 (14, N'estrela', N'I'), (15, N'boca', N'M'), (16, N'peixe', N'F'), (17, N'cálice', N'U'),
 (18, N'círculo', N'O'), (19, N'asa', N'V'), (21, N'olho aberto', N'E');

CREATE TABLE Inscricoes (
    Id         INT            PRIMARY KEY,
    Local      NVARCHAR(40)   NOT NULL,
    CopiadaPor NVARCHAR(80)   NOT NULL,
    Sequencia  NVARCHAR(400)  NOT NULL   -- códigos dos glifos, separados por vírgula
);
INSERT INTO Inscricoes VALUES
 (1, N'Pedral dos Macacos', N'Beatriz Montenegro', N'19,18,9,13,21,15'),
 (2, N'Cidade de Pedra',    N'Beatriz Montenegro', N'21,9,21,0,7,12,18,6,3,7,0,11,17,7,4,3,18,0,13,6,21,2,0,2,18,15,21,15'),
 (3, N'Poço Sem Fundo',     N'Lauro Pinheiro',     N'3,18,6,15,21');
GO

/* ---------------------------------------------------------------- */
CREATE USER detetive WITHOUT LOGIN;
GRANT SELECT TO detetive;
GO
PRINT 'Banco Arapua criado com sucesso.';
