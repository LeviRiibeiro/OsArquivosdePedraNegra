// App de desktop: procura o SQL Server, prepara os bancos e abre o jogo numa janela.
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

// O jogo roda em app://pedranegra. Origem fixa = o progresso salvo (localStorage) não se perde
// entre uma abertura e outra (com localhost:<porta aleatória> ele sumiria).
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();

const sql = require('../server/sql');
const { ensureDatabases } = require('../server/databases');

const CONFIG_FILE = () => path.join(app.getPath('userData'), 'config.json');
const loadConfig = () => { try { return JSON.parse(fs.readFileSync(CONFIG_FILE(), 'utf8')); } catch { return {}; } };
const saveConfig = (c) => { fs.mkdirSync(path.dirname(CONFIG_FILE()), { recursive: true }); fs.writeFileSync(CONFIG_FILE(), JSON.stringify(c, null, 2)); };

// Ordem de procura: o que deu certo da última vez, a instância padrão, o Express e o LocalDB.
const CANDIDATES = ['.', '.\\SQLEXPRESS', '(localdb)\\MSSQLLocalDB'];
const MIN_MAJOR = 16; // SQL Server 2022: necessário para STRING_SPLIT com ordinal (Caso 3)

let win = null;
let gamePort = null;

function status(payload) { if (win && !win.isDestroyed()) win.webContents.send('boot:status', payload); }

async function findServer(preferred) {
  const tried = [];
  const list = [...new Set([preferred, ...CANDIDATES].filter(Boolean))];
  for (const s of list) {
    status({ step: 'server', text: `Procurando o SQL Server em ${s} ...` });
    const p = await sql.probe(s);
    if (p.ok) return { ...p, tried };
    tried.push({ server: s, error: p.error });
    if (p.notFound) break;
  }
  return { ok: false, tried };
}

async function boot({ server: manualServer } = {}) {
  const cfg = loadConfig();

  status({ step: 'sqlcmd', text: 'Procurando as ferramentas do SQL Server...' });
  const exe = sql.findSqlcmd();
  if (!exe) {
    return status({ step: 'error', kind: 'nosqlcmd', text: 'Não encontrei o sqlcmd, a ferramenta que o jogo usa para conversar com o SQL Server.' });
  }

  const found = await findServer(manualServer || cfg.server);
  if (!found.ok) {
    return status({ step: 'error', kind: 'noserver', text: 'Não encontrei nenhum SQL Server nesta máquina.', tried: found.tried });
  }
  if (!found.sysadmin) {
    return status({ step: 'error', kind: 'noperm', text: `Conectei em ${found.server}, mas seu usuário do Windows não tem permissão para criar os bancos do jogo.` });
  }
  saveConfig({ ...cfg, server: found.server });
  status({ step: 'server-ok', text: `SQL Server ${found.major} encontrado em ${found.server} (${found.edition}).`, warn: found.major < MIN_MAJOR ? 'Versão antiga: alguns capítulos do Caso 3 precisam do SQL Server 2022 ou mais novo.' : null });

  try {
    await ensureDatabases({
      onProgress: (p) => status({ step: 'db', ...p, text: p.etapa === 'criando' ? `Preparando os arquivos do Caso ${p.caso}: ${p.titulo}...` : p.etapa === 'pronto' ? `Caso ${p.caso} pronto.` : `Conferindo o Caso ${p.caso}...` }),
    });
  } catch (e) {
    return status({ step: 'error', kind: 'setup', text: 'Falhou ao preparar os bancos: ' + e.message });
  }

  if (!gamePort) gamePort = await require('../server/server').start(0);
  status({ step: 'done', text: 'Tudo pronto.' });
  setTimeout(() => win.loadURL('app://pedranegra/'), 700);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 1000, minHeight: 640,
    backgroundColor: '#06080b',
    title: 'Os Arquivos de Pedra Negra',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  if (SMOKE) attachSmoke(win);
  win.loadFile(path.join(__dirname, 'boot.html'));

  // F11 tela cheia · Ctrl+Shift+I ferramentas de desenvolvedor (útil para depurar)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  // links externos abrem no navegador do sistema
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  // app://pedranegra/... -> servidor interno do jogo (páginas e API)
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    const target = `http://127.0.0.1:${gamePort}${u.pathname}${u.search}`;
    const init = { method: req.method, headers: req.headers };
    if (req.method !== 'GET' && req.method !== 'HEAD') { init.body = req.body; init.duplex = 'half'; }
    return net.fetch(target, init);
  });

  ipcMain.handle('boot:start', (_e, opts) => boot(opts || {}));
  ipcMain.handle('boot:open', (_e, url) => shell.openExternal(url));
  createWindow();
});

// ---- Autoteste: PEDRANEGRA_SMOKE=<pasta> tira prints, testa a API e fecha o app ----
const SMOKE = process.env.PEDRANEGRA_SMOKE;
function attachSmoke(w) {
  {
    const shot = async (name) => fs.writeFileSync(path.join(SMOKE, name), (await win.capturePage()).toPNG());
    setTimeout(() => shot('1-boot.png'), 1500);
    const timeout = setTimeout(() => { fs.writeFileSync(path.join(SMOKE, 'result.json'), '{"error":"timeout"}'); app.quit(); }, 90000);
    w.webContents.on('did-finish-load', async () => {
      if (!w.webContents.getURL().startsWith('app://')) return;
      await new Promise((r) => setTimeout(r, 2500));
      await shot('2-title.png');
      const result = await w.webContents.executeJavaScript(`(async () => {
        const cases = await (await fetch('/api/cases')).json();
        const q = await (await fetch('/api/query', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ case: 3, sql: "SELECT TOP 2 Nome FROM Membros ORDER BY Id; SELECT value FROM STRING_SPLIT('a,b', ',', 1) ORDER BY ordinal" }) })).json();
        const bad = await (await fetch('/api/query', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ case: 1, sql: 'DROP TABLE Moradores' }) })).json();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }));
        return { origin: location.origin, casos: cases.map((c) => c.id), consulta: q, tentativaDeDrop: bad.errors };
      })()`);
      await new Promise((r) => setTimeout(r, 1200));
      await shot('3-casos.png');
      fs.writeFileSync(path.join(SMOKE, 'result.json'), JSON.stringify(result, null, 2));
      clearTimeout(timeout);
      app.quit();
    });
  }
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
