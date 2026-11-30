# Os Arquivos de Pedra Negra

Mistérios de horror cósmico em pixel art para estudar **SQL Server**.
São três casos ligados por uma mesma história, e cada um tem o próprio banco de dados. A dificuldade sobe de capítulo em capítulo e de caso em caso: você só avança se consultar os dados de verdade.

## Versão instalável (Windows)

`npm run dist` gera `dist/PedraNegra-Setup-<versão>.exe`. O app instalado:

1. procura o `sqlcmd` e um SQL Server na máquina (instância padrão, `.\SQLEXPRESS` ou LocalDB). Se não achar, a própria tela explica o que instalar e aceita o nome de outra instância;
2. cria os bancos que faltam e recria só os que mudaram numa versão nova (cada banco guarda o hash do script que o criou);
3. abre o jogo numa janela própria (`F11` = tela cheia). O progresso fica salvo no app.

**O instalador leva junto os componentes da Microsoft** (cerca de 76 MB, baixados e conferidos por `npm run prereqs`) e instala só o que estiver faltando:

| Componente | Quando instala |
|---|---|
| ODBC Driver 18 for SQL Server | se não houver o driver 18 |
| sqlcmd (Command Line Utilities) | se não houver sqlcmd |
| SQL Server 2025 Express LocalDB | se a máquina não tiver nenhum SQL Server |

O instalador mostra os termos de licença (o jogo é GPL-3, os componentes são da Microsoft), pede permissão de administrador uma vez e apaga os `.msi` no final. Como ele não tem assinatura digital, o Windows pode mostrar "o Windows protegeu o computador": basta clicar em *Mais informações → Executar assim mesmo*.

Para desenvolver: `npm run app` abre o app sem empacotar. Com `$env:PEDRANEGRA_SMOKE = '<pasta>'`, o app tira prints, testa a API e fecha sozinho (autoteste).

## Como rodar no navegador (desenvolvimento)

Requisitos: SQL Server local (instância padrão), `sqlcmd` e Node.js.

```powershell
npm run setup
```

```powershell
npm start
```

Depois é só abrir http://localhost:3000.

| Comando | O que faz |
|---|---|
| `npm run setup` | Cria (ou **recria do zero**) os bancos de todos os casos |
| `npm run setup -- 2` | Recria só o banco do Caso 2 |
| `npm run check` | Roda a solução oficial de cada capítulo e confere se a resposta aparece |
| `npm start` | Sobe o jogo em http://localhost:3000 |

Para usar outra instância: `$env:SQL_SERVER = '.\SQLEXPRESS'` antes dos comandos.

## Casos

| Caso | Ano | Banco | Dificuldade | O que você pratica |
|---|---|---|---|---|
| 1. Os Arquivos de Pedra Negra | 1927 | `PedraNegra` | ☠ | SELECT, WHERE, ORDER BY/TOP, LIKE, GROUP BY, HAVING, INNER/LEFT JOIN, subconsultas, CTE, LAG |
| 2. O Sanatório de Vale Cinzento | 1929 | `ValeCinzento` | ☠☠ | JOIN em cadeia, CASE, STRING_AGG, JOIN sem chave, ROW_NUMBER, soma acumulada, LAG particionado, INTERSECT/EXCEPT |
| 3. O Silêncio da Expedição Arapuã | 1931 | `Arapua` | ☠☠☠ | CTE recursiva, JSON (OPENJSON), CROSS APPLY, STRING_SPLIT com ordinal, gaps & islands, caminhos em grafo, divisão relacional |

Os casos seguintes ficam "lacrados" até você terminar o anterior, mas dá para abri-los mesmo assim (o jogo pede confirmação). Vários capítulos têm **armadilhas**: dados feitos para que a consulta "quase certa" dê a resposta errada.

## Prólogo, som e atalhos

- Cada caso abre com um prólogo em cutscene. `Enter`/`Espaço` avança e `Esc` pula. Para rever: **Capítulos → Ver prólogo** ou "rever prólogo" no arquivo de casos.
- Música e efeitos são chiptune gerados em tempo real (`public/audio.js`), com uma trilha por caso. `M` liga/desliga a música e `S` os efeitos.
- Atalhos: `Ctrl+Enter` executa · `Esc` sai do campo · `E` editor · `R` resposta · `D` dica · `G` grimório · `X` exemplo · `L` limpar · `C` capítulos · `K` arquivo de casos · `N`/`P` próximo/anterior · `Alt+↑↓` histórico · `H` ou `F1` lista todos.

## Como funciona por dentro

- `database/casoN.sql`: tabelas e dados de cada caso (collation `CI_AI`, que ignora maiúsculas e acentos).
- `server/cases/casoN.js`: prólogo, capítulos, lições, perguntas e respostas. As respostas ficam só no servidor.
- `server/sql.js`: roda as consultas pelo `sqlcmd` como o usuário `detetive`, que **só pode ler** (`EXECUTE AS USER ... WITH NO REVERT`).
- `server/answers.js`: compara respostas tolerando acentos, títulos ("Dr."), formatos de data e unidades ("45 km").
- `public/`: interface. `scene.js` desenha as cenas e `audio.js` faz a música.
- O progresso fica no navegador (localStorage), separado por caso.

### Criando um caso novo

1. `database/caso4.sql`: cria o banco (copie o cabeçalho e o usuário `detetive` de um caso existente).
2. `server/cases/caso4.js`: metadados, prólogo e capítulos (mesmo formato dos outros).
3. Adicione `require('./caso4')` em `server/cases/index.js`.
4. Rode `npm run setup -- 4` e `npm run check`.
