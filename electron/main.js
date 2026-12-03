const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) app.quit();

let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600,
    title: 'AMR Plate Report',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true,
    backgroundColor: '#F4F2EE',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.removeMenu();

  // The report opens its print view in a pop-up (window.open). Keep it in-app and make print() save a PDF.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'about:blank' || url === '') {
      return { action: 'allow', overrideBrowserWindowOptions: {
        width: 900, height: 900, autoHideMenuBar: true,
        icon: path.join(__dirname, 'build', 'icon.ico'),
        webPreferences: { preload: path.join(__dirname, 'preload-print.js'), contextIsolation: false, nodeIntegration: false, sandbox: true }
      } };
    }
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'PlateReport.html'));
}

ipcMain.on('print-to-pdf', async (event) => {
  const wc = event.sender;
  const owner = BrowserWindow.fromWebContents(wc);
  try {
    const title = (wc.getTitle() || 'Report').replace(/[\\/:*?"<>|]/g, '_');
    const data = await wc.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: 'A4' });
    const r = await dialog.showSaveDialog(owner, {
      title: 'Save PDF', defaultPath: path.join(app.getPath('documents'), title + '.pdf'),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (r.canceled || !r.filePath) return;
    fs.writeFileSync(r.filePath, data);
    shell.showItemInFolder(r.filePath);
  } catch (e) {
    dialog.showErrorBox('PDF', String(e && e.message || e));
  }
});

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
