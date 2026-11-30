// Baixa os instaladores oficiais da Microsoft que vão dentro do setup do jogo
// e confere a assinatura digital de cada um. Os .msi não vão para o git.
//   node scripts/fetch-prereqs.js     (o `npm run dist` chama sozinho se faltar algum)
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(__dirname, '..', 'installer', 'prereqs');
// Links das páginas de download da Microsoft (learn.microsoft.com), conferidos em 30/11/2026
const ODBC = 'https://go.microsoft.com/fwlink/?linkid=2378279';      // ODBC Driver 18.7.1.1 x64
const SQLCMD = 'https://go.microsoft.com/fwlink/?linkid=2370127';    // Command Line Utilities 17.0.4055.5 x64
const EXPRESS = 'https://go.microsoft.com/fwlink/?linkid=2216019';   // SQL Server 2025 Express (baixa só o LocalDB)

const ps = (cmd) => execFileSync('powershell', ['-NoProfile', '-Command', cmd], { encoding: 'utf8' }).trim();
const download = (url, file) => execFileSync('curl.exe', ['-sSL', '--fail', '-o', file, url], { stdio: 'inherit' });

function checkSignature(file) {
  const out = ps(`$s = Get-AuthenticodeSignature '${file}'; "$($s.Status)|$($s.SignerCertificate.Subject)"`);
  const [status, subject] = out.split('|');
  if (status !== 'Valid' || !/O=Microsoft Corporation/.test(subject)) {
    fs.unlinkSync(file);
    throw new Error(`${path.basename(file)}: assinatura inválida (${status}, ${subject})`);
  }
}

function fetchIfMissing(name, getter) {
  const file = path.join(DIR, name);
  if (fs.existsSync(file)) return console.log(`✓ ${name} (já existe)`);
  console.log(`> baixando ${name}...`);
  getter(file);
  checkSignature(file);
  console.log(`✓ ${name}  ${(fs.statSync(file).size / 1048576).toFixed(1)} MB, assinado pela Microsoft`);
}

fs.mkdirSync(DIR, { recursive: true });
fetchIfMissing('msodbcsql.msi', (f) => download(ODBC, f));
fetchIfMissing('MsSqlCmdLnUtils.msi', (f) => download(SQLCMD, f));
fetchIfMissing('SqlLocalDB.msi', (f) => {
  // O instalador do Express tem um modo que baixa só o pacote do LocalDB
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pedranegra-ssei-'));
  const ssei = path.join(tmp, 'SQL2025-SSEI-Expr.exe');
  download(EXPRESS, ssei);
  checkSignature(ssei);
  const media = path.join(tmp, 'media');
  execFileSync(ssei, ['/ACTION=Download', `/MEDIAPATH=${media}`, '/MEDIATYPE=LocalDB', '/QUIET', '/LANGUAGE=en-US'], { stdio: 'inherit' });
  fs.copyFileSync(path.join(media, 'en-US', 'SqlLocalDB.msi'), f);
  fs.rmSync(tmp, { recursive: true, force: true });
});
console.log('Pré-requisitos prontos.');
