// Runs in the pop-up print window only: turns window.print() into "save as PDF".
const { ipcRenderer } = require('electron');
window.print = () => ipcRenderer.send('print-to-pdf');
