'use strict';

const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = 'OpenWeb Link Launcher';
const SEARCH_URL = 'https://www.google.com/search?q=';
let mainWindow = null;
let library = { bookmarks: [], history: [] };

function libraryPath() {
  return path.join(app.getPath('userData'), 'browser-library.json');
}

function loadLibrary() {
  try {
    const parsed = JSON.parse(fs.readFileSync(libraryPath(), 'utf8'));
    library = {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    library = { bookmarks: [], history: [] };
  }
}

function saveLibrary() {
  try {
    fs.mkdirSync(path.dirname(libraryPath()), { recursive: true });
    fs.writeFileSync(libraryPath(), JSON.stringify(library, null, 2), 'utf8');
  } catch (error) {
    console.error('Could not save launcher library:', error);
  }
}

function safeHttpUrl(rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return null;

  let candidate = value;
  if (/^https?:\/\//i.test(candidate)) {
    // Keep the supplied web scheme.
  } else if (/^[a-z][a-z\d+.-]*:/i.test(candidate)) {
    return null;
  } else if (candidate.includes(' ') || !candidate.includes('.')) {
    candidate = SEARCH_URL + encodeURIComponent(candidate);
  } else {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function publicState() {
  return { library };
}

function sendState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('launcher:state', publicState());
  }
}

function assertMainSender(event) {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents);
}

function addHistory(url) {
  const newest = library.history[0];
  if (newest && newest.url === url && Date.now() - newest.visitedAt < 5000) return;
  let title = url;
  try { title = new URL(url).hostname.replace(/^www\./, ''); } catch { /* keep URL */ }
  library.history.unshift({ url, title, visitedAt: Date.now() });
  library.history = library.history.slice(0, 300);
  saveLibrary();
}

async function openInDefaultBrowser(rawUrl) {
  const url = safeHttpUrl(rawUrl);
  if (!url) {
    mainWindow?.webContents.send('launcher:notice', 'Enter a valid website address or search phrase. Only regular HTTP and HTTPS links are supported.');
    return false;
  }
  try {
    await shell.openExternal(url);
    addHistory(url);
    sendState();
    mainWindow?.webContents.send('launcher:notice', 'Opened in your device’s default browser. Its normal website and network controls still apply.');
    return true;
  } catch (error) {
    mainWindow?.webContents.send('launcher:notice', `Could not open the default browser: ${error.message}`);
    return false;
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 820,
    minWidth: 700,
    minHeight: 560,
    backgroundColor: '#101116',
    title: APP_NAME,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Focus address bar', accelerator: 'CmdOrCtrl+L', click: () => mainWindow?.webContents.send('launcher:focus-address') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'About OpenWeb', click: () => mainWindow?.webContents.send('launcher:notice', 'OpenWeb is a desktop link launcher. It opens links in your device’s default browser and does not replace its access controls.') }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  app.setName(APP_NAME);
  loadLibrary();

  ipcMain.handle('launcher:get-state', (event) => assertMainSender(event) ? publicState() : null);
  ipcMain.handle('launcher:open-url', (event, rawUrl) => assertMainSender(event) ? openInDefaultBrowser(rawUrl) : false);
  ipcMain.handle('launcher:add-bookmark', (event, rawUrl) => {
    if (!assertMainSender(event)) return publicState();
    const url = safeHttpUrl(rawUrl);
    if (!url || !/^https?:\/\//i.test(url)) return publicState();
    if (!library.bookmarks.some((item) => item.url === url)) {
      let title = url;
      try { title = new URL(url).hostname.replace(/^www\./, ''); } catch { /* keep URL */ }
      library.bookmarks.unshift({ title, url });
      library.bookmarks = library.bookmarks.slice(0, 100);
      saveLibrary();
    }
    sendState();
    return publicState();
  });
  ipcMain.handle('launcher:remove-bookmark', (event, url) => {
    if (!assertMainSender(event)) return;
    library.bookmarks = library.bookmarks.filter((item) => item.url !== url);
    saveLibrary();
    sendState();
  });
  ipcMain.handle('launcher:clear-history', (event) => {
    if (!assertMainSender(event)) return;
    library.history = [];
    saveLibrary();
    sendState();
  });

  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
