const { app, BrowserWindow, shell, session, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

function readUrl() {
  try {
    const u = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')).url;
    if (u) return u;
  } catch (e) {}
  return '';
}
const APP_URL = readUrl();

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win;
function create() {
  if (!APP_URL) {
    dialog.showErrorBox('AMR Equipment Report', 'App URL is not configured (config.json).');
    app.quit(); return;
  }
  const origin = new URL(APP_URL).origin;
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600,
    title: 'AMR Equipment Report',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true,
    backgroundColor: '#EBEEF2',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.removeMenu();

  // camera (QR scanner) allowed for the app itself only
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => {
    cb(['media', 'clipboard-sanitized-write', 'fullscreen'].includes(perm) && wc.getURL().startsWith(origin));
  });

  // links to other sites open in the normal browser; same-site / blob / about pages stay in-app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(origin) || url.startsWith('blob:') || url === 'about:blank') return { action: 'allow' };
    shell.openExternal(url); return { action: 'deny' };
  });

  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'));
  });
  win.loadURL(APP_URL);
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
