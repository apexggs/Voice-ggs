const { app, BrowserWindow, ipcMain, dialog, shell, session, Menu } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { execFile } = require('child_process');

const NAME = "Voice GG's";
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 960, minHeight: 640,
    title: NAME, backgroundColor: '#000000', autoHideMenuBar: true,
    icon: path.join(__dirname, 'src', 'logo.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

const safeName = (n) => path.basename(String(n)).replace(/[<>:"/\\|?*]/g, '_');

ipcMain.handle('save', async (_e, kind, name, bytes) => {
  const folder = path.join(app.getPath('music'), NAME);
  await fs.mkdir(folder, { recursive: true });
  let target = path.join(folder, safeName(name));
  if (kind === 'save') {
    const r = await dialog.showSaveDialog(win, { defaultPath: target });
    if (r.canceled) return null;
    target = r.filePath;
  }
  await fs.writeFile(target, Buffer.from(bytes));
  if (kind === 'share') shell.showItemInFolder(target);
  return target;
});

// Text to voice with the speech engine built into Windows (offline, free).
ipcMain.handle('tts', async (_e, text) => {
  if (process.platform !== 'win32') throw new Error('Windows only');
  const out = path.join(app.getPath('temp'), `voiceggs-tts-${Date.now()}.wav`);
  // The text is passed through an environment variable, never as part of the script.
  const script = 'Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile($env:VGG_OUT); $s.Speak($env:VGG_TEXT); $s.Dispose()';
  await new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
      { env: { ...process.env, VGG_TEXT: String(text).slice(0, 2000), VGG_OUT: out }, windowsHide: true, timeout: 60000 },
      (err) => (err ? reject(err) : resolve()));
  });
  const data = await fs.readFile(out);
  await fs.rm(out, { force: true });
  return data;
});

ipcMain.handle('sound', () => {
  if (process.platform === 'win32') execFile('control.exe', ['mmsys.cpl,,1']);
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    app.setAppUserModelId('com.voiceggs.app');
    Menu.setApplicationMenu(null);
    // Only our own local page may use the microphone and speakers.
    const local = (url) => String(url).startsWith('file://');
    const allowed = ['media', 'speaker-selection'];
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(allowed.includes(perm) && local(wc.getURL())));
    session.defaultSession.setPermissionCheckHandler((_wc, perm, origin) => allowed.includes(perm) && local(origin));
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
