const { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage, ipcMain, Notification } = require('electron');
const path = require('path');

let win = null;
let tray = null;
let alwaysOnTop = false;
let lastChimeHour = -1;  // prevent duplicate hourly chimes

function createWindow() {
  win = new BrowserWindow({
    width: 560,
    height: 440,
    minWidth: 420,
    minHeight: 340,
    resizable: true,
    frame: false,
    transparent: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile('clock.html');
  win.setAlwaysOnTop(false, 'screen-saver');
  win.center();

  win.on('closed', () => { win = null; });
}

function createTray() {
  const icon = nativeImage.createFromBuffer(Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA' +
    'TklEQVQ4T2NkYPj/n4EBBJgYKAQMowYMfSx4ev8TA/3ihQ8YE' +
    'MEXLFiwEE0GBQMDAyyMwAJiYhhn////DAwMDMgKGBgYGBhIMQ' +
    'QmxsjIAMDAwAAAA///sLkEPAAAABklEQVQDAADP5gEIRt/H' +
    'lgAAAABJRU5ErkJggg==', 'base64'), { width: 16, height: 16 });

  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  updateTrayMenu();
  tray.setToolTip('桌面时钟');
  tray.on('double-click', () => {
    if (win) win.isVisible() ? win.hide() : win.show();
  });
}

function updateTrayMenu() {
  const ctx = Menu.buildFromTemplate([
    {
      label: '显示窗口', click: () => {
        if (win) { win.show(); win.focus(); }
      }
    },
    {
      label: '隐藏窗口', click: () => {
        if (win) win.hide();
      }
    },
    {
      label: '窗口置顶', type: 'checkbox', checked: alwaysOnTop, click: (mi) => {
        alwaysOnTop = mi.checked;
        if (win) win.setAlwaysOnTop(alwaysOnTop, 'screen-saver');
      }
    },
    { type: 'separator' },
    {
      label: '退出', click: () => {
        app.quit();
      }
    },
  ]);
  tray.setContextMenu(ctx);
}

// IPC handlers
ipcMain.on('minimize-window', () => {
  if (win) win.minimize();
});

ipcMain.on('resize-window', (_event, w, h) => {
  if (win) {
    win.setSize(Math.ceil(w), Math.ceil(h), true);
  }
});

ipcMain.on('toggle-always-on-top', () => {
  alwaysOnTop = !alwaysOnTop;
  if (win) win.setAlwaysOnTop(alwaysOnTop, 'screen-saver');
  updateTrayMenu();
});

ipcMain.on('hide-window', () => {
  if (win) win.hide();
});

ipcMain.on('close-window', () => {
  app.quit();
});

// ── Hourly chime (system notification) ─────────────
function getChimeText() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();

  let label;
  if (h === 0) label = '午夜12点';
  else if (h < 6) label = '凌晨' + h + '点';
  else if (h < 9) label = '早上' + h + '点';
  else if (h < 12) label = '上午' + (h === 0 ? 12 : h) + '点';
  else if (h === 12) label = '中午12点';
  else if (h < 18) label = '下午' + (h - 12) + '点';
  else label = '晚上' + (h - 12) + '点';

  return `🕐 现在是${label}整`;
}

function startChime() {
  setInterval(() => {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();

    // Fire notification at exactly xx:00:00 of each hour
    if (m === 0 && s === 0 && h !== lastChimeHour) {
      lastChimeHour = h;
      const n = new Notification({
        title: '桌面时钟 · 整点报时',
        body: getChimeText(),
        silent: false,
        urgency: 'normal',
      });
      n.show();
    }

    // Reset at xx:00:01 to allow next hour
    if (m === 0 && s === 1) {
      // keep lastChimeHour as-is for guard; will update next hour
    }
  }, 1000);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  startChime();

  globalShortcut.register('CommandOrControl+Shift+T', () => {
    if (win) win.isVisible() ? win.hide() : win.show();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
