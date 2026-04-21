'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs   = require('fs/promises');

// Raiz do projeto (dois níveis acima de src/main/)
const ROOT_DIR = path.resolve(__dirname, '..', '..');

// Candidatos lidos de data/candidates.json
const CANDIDATES_FILE = path.join(ROOT_DIR, 'data', 'candidates.json');

// Retorna o caminho do arquivo de votos (app.getPath só funciona após app.ready)
function getVotesFile() {
  return path.join(app.getPath('userData'), 'votes.json');
}

// ─── Segurança: garante que o caminho está dentro do diretório base ───────────
function assertSafePath(filePath, baseDir) {
  const resolved = path.resolve(filePath);
  const base     = path.resolve(baseDir);
  if (!resolved.startsWith(base + path.sep) && resolved !== base) {
    throw new Error('Caminho fora do diretório permitido: ' + resolved);
  }
}

// ─── Cria a janela principal ──────────────────────────────────────────────────
function createWindow() {
  const win = new BrowserWindow({
    width: 860,
    height: 620,
    resizable: false,
    webPreferences: {
      preload: path.join(ROOT_DIR, 'src', 'preload', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(ROOT_DIR, 'src', 'renderer', 'index.html'));

  if (!app.isPackaged) {
    win.webContents.openDevTools({ mode: 'detach' });
    win.webContents.on('console-message', function (_e, level, msg, line, src) {
      console.log('[RENDERER] ' + msg + ' (level=' + level + ' line=' + line + ')');
    });
  }
}

// ─── Inicialização ────────────────────────────────────────────────────────────
app.whenReady().then(function () {
  createWindow();
  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// ─── IPC: envia lista de candidatos ao renderer ───────────────────────────────
ipcMain.handle('get-candidates', async function () {
  try {
    const raw = await fs.readFile(CANDIDATES_FILE, 'utf8');
    return { success: true, candidates: JSON.parse(raw) };
  } catch (err) {
    console.error('Erro ao ler candidatos:', err);
    return { success: false, candidates: {} };
  }
});

// ─── IPC: registra um voto ────────────────────────────────────────────────────
ipcMain.handle('confirm-vote', async function (_event, voteData) {
  try {
    const candidate = String((voteData && voteData.candidate) || '').slice(0, 50);
    const details   = (voteData && voteData.details)
      ? {
          name:  String(voteData.details.name  || '').slice(0, 100),
          party: String(voteData.details.party || '').slice(0, 50),
        }
      : null;

    const votesFile = getVotesFile();
    assertSafePath(votesFile, app.getPath('userData'));

    let votes = [];
    try {
      const raw = await fs.readFile(votesFile, 'utf8');
      votes = JSON.parse(raw || '[]');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    votes.push({ candidate: candidate, details: details, time: new Date().toISOString() });
    await fs.writeFile(votesFile, JSON.stringify(votes, null, 2), 'utf8');

    console.log('[VOTO REGISTRADO] ' + candidate);
    return { success: true };
  } catch (err) {
    console.error('Erro ao gravar voto:', err);
    return { success: false, message: 'Falha ao gravar voto.' };
  }
});

// ─── IPC: retorna resultados agregados ───────────────────────────────────────
ipcMain.handle('get-results', async function () {
  try {
    const votesFile = getVotesFile();
    const raw       = await fs.readFile(votesFile, 'utf8');
    const votes     = JSON.parse(raw || '[]');

    const totals = votes.reduce(function (acc, v) {
      const key = v.candidate || 'DESCONHECIDO';
      acc[key]  = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return { success: true, totals: totals, totalVotes: votes.length };
  } catch (err) {
    if (err.code === 'ENOENT') return { success: true, totals: {}, totalVotes: 0 };
    console.error('Erro ao ler resultados:', err);
    return { success: false, message: 'Falha ao ler resultados.' };
  }
});
