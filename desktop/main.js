const {
  app,
  BaseWindow,
  WebContentsView,
  ipcMain,
  Menu,
  Tray,
  Notification,
  nativeImage,
  nativeTheme,
  shell,
  session,
  dialog,
} = require('electron');
const path = require('path');
const fs = require('fs');

const configPath = path.join(__dirname, 'config.json');
const defaultConfig = {
  appName: 'DuaWA',
  slot1Label: 'Slot 1 · Utama',
  slot2Label: 'Slot 2 · Cadangan',
  defaultLayout: 'split',
  splitRatio: 0.5,
  zoomFactor: 1.0,
  enableNotifications: true,
  enableSound: true,
  minimizeToTray: true,
  autoStartWindows: false,
  alwaysOnTop: false,
  memorySaver: true,
  hardwareAcceleration: true,
};

let config = { ...defaultConfig };
try {
  if (fs.existsSync(configPath)) {
    config = { ...defaultConfig, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
  }
} catch {
  config = { ...defaultConfig };
}

if (!config.hardwareAcceleration) {
  app.disableHardwareAcceleration();
}
if (config.memorySaver) {
  app.commandLine.appendSwitch('js-flags', '--max-old-space-size=512');
}
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

const TOOLBAR_HEIGHT = 42;
const DIVIDER_WIDTH = 1;
const WHATSAPP_URL = 'https://web.whatsapp.com';
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SPLIT_RATIOS = [0.5, 0.6, 0.4];

let mainWindow = null;
let toolbarView = null;
let slotViews = { 1: null, 2: null };
let tray = null;
let isQuitting = false;
let saveStateTimer = null;

function getStateFilePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadSavedState() {
  try {
    const file = getStateFilePath();
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, 'utf8')) || {};
  } catch {
    return {};
  }
}

const savedState = loadSavedState();

const state = {
  layout: ['split', 'slot1', 'slot2'].includes(savedState.layout)
    ? savedState.layout
    : config.defaultLayout || 'split',
  splitRatio:
    typeof savedState.splitRatio === 'number' && savedState.splitRatio >= 0.3 && savedState.splitRatio <= 0.7
      ? savedState.splitRatio
      : Number(config.splitRatio) || 0.5,
  muted: {
    1: Boolean(savedState.muted && savedState.muted[1]),
    2: Boolean(savedState.muted && savedState.muted[2]),
  },
  unread: { 1: 0, 2: 0 },
  alwaysOnTop:
    typeof savedState.alwaysOnTop === 'boolean'
      ? savedState.alwaysOnTop
      : Boolean(config.alwaysOnTop),
  dnd: Boolean(savedState.dnd),
  theme: savedState.theme === 'dark' || savedState.theme === 'light'
    ? savedState.theme
    : nativeTheme.shouldUseDarkColors
    ? 'dark'
    : 'light',
};

function scheduleSaveState() {
  if (saveStateTimer) clearTimeout(saveStateTimer);
  saveStateTimer = setTimeout(() => {
    try {
      const payload = {
        layout: state.layout,
        splitRatio: state.splitRatio,
        muted: state.muted,
        alwaysOnTop: state.alwaysOnTop,
        dnd: state.dnd,
        theme: state.theme,
      };
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isMaximized() && !mainWindow.isMinimized()) {
        payload.bounds = mainWindow.getBounds();
      } else if (savedState.bounds) {
        payload.bounds = savedState.bounds;
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        payload.maximized = mainWindow.isMaximized();
      }
      fs.mkdirSync(app.getPath('userData'), { recursive: true });
      fs.writeFileSync(getStateFilePath(), JSON.stringify(payload, null, 2), 'utf8');
    } catch {
      // ignore disk write errors
    }
  }, 300);
}

// Pastikan hanya 1 instance berjalan
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}

function getIconPath() {
  const icon = path.join(__dirname, 'assets', 'icon.png');
  return fs.existsSync(icon) ? icon : undefined;
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!mainWindow.isVisible()) mainWindow.show();
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
}

function extractUnreadCount(title) {
  const match = String(title || '').match(/\((\d+)\)/);
  return match ? parseInt(match[1], 10) : 0;
}

function sendStateToToolbar() {
  if (toolbarView && !toolbarView.webContents.isDestroyed()) {
    toolbarView.webContents.send('state:update', state);
  }
  const totalUnread = state.unread[1] + state.unread[2];
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setTitle(totalUnread > 0 ? `(${totalUnread}) ${config.appName}` : config.appName);
  }
  if (tray) {
    tray.setToolTip(
      totalUnread > 0
        ? `${config.appName} — ${totalUnread} pesan belum dibaca`
        : `${config.appName} — Dual WhatsApp PC`
    );
  }
}

function updateBounds() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const [width, height] = mainWindow.getContentSize();
  const bodyH = Math.max(100, height - TOOLBAR_HEIGHT);

  toolbarView.setBounds({ x: 0, y: 0, width, height: TOOLBAR_HEIGHT });

  if (state.layout === 'split') {
    const splitX = Math.floor(width * state.splitRatio);
    slotViews[1].setVisible(true);
    slotViews[2].setVisible(true);
    slotViews[1].setBounds({
      x: 0,
      y: TOOLBAR_HEIGHT,
      width: Math.max(100, splitX - DIVIDER_WIDTH),
      height: bodyH,
    });
    slotViews[2].setBounds({
      x: splitX,
      y: TOOLBAR_HEIGHT,
      width: Math.max(100, width - splitX),
      height: bodyH,
    });
  } else if (state.layout === 'slot1') {
    slotViews[1].setVisible(true);
    slotViews[2].setVisible(false);
    slotViews[1].setBounds({ x: 0, y: TOOLBAR_HEIGHT, width, height: bodyH });
  } else {
    slotViews[1].setVisible(false);
    slotViews[2].setVisible(true);
    slotViews[2].setBounds({ x: 0, y: TOOLBAR_HEIGHT, width, height: bodyH });
  }
}

function notifySlot(slotId, title, body) {
  if (!config.enableNotifications || state.dnd || state.muted[slotId]) return;
  if (!Notification.isSupported()) return;

  const slotName = slotId === 1 ? config.slot1Label : config.slot2Label;
  const n = new Notification({
    title: `${slotName} · ${title}`,
    body: body || 'Pesan baru diterima di WhatsApp',
    silent: !config.enableSound,
    icon: getIconPath(),
  });
  n.on('click', () => {
    showMainWindow();
    state.layout = slotId === 1 ? 'slot1' : 'slot2';
    updateBounds();
    sendStateToToolbar();
    scheduleSaveState();
  });
  n.show();
  if (mainWindow && !mainWindow.isFocused()) {
    mainWindow.flashFrame(true);
  }
}

function attachShortcuts(webContents, slotId) {
  webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta)) return;
    const key = (input.key || '').toLowerCase();

    if (!input.shift && key === '1') {
      event.preventDefault();
      state.layout = 'split';
      updateBounds();
      sendStateToToolbar();
      scheduleSaveState();
    } else if (!input.shift && key === '2') {
      event.preventDefault();
      state.layout = 'slot1';
      updateBounds();
      sendStateToToolbar();
      scheduleSaveState();
    } else if (!input.shift && key === '3') {
      event.preventDefault();
      state.layout = 'slot2';
      updateBounds();
      sendStateToToolbar();
      scheduleSaveState();
    } else if (input.shift && key === 'r') {
      event.preventDefault();
      [1, 2].forEach((id) => {
        if (slotViews[id] && !slotViews[id].webContents.isDestroyed()) {
          slotViews[id].webContents.reload();
        }
      });
    } else if (!input.shift && key === 'r' && slotId) {
      event.preventDefault();
      if (slotViews[slotId] && !slotViews[slotId].webContents.isDestroyed()) {
        slotViews[slotId].webContents.reload();
      }
    } else if (input.shift && key === 'p') {
      event.preventDefault();
      state.alwaysOnTop = !state.alwaysOnTop;
      mainWindow.setAlwaysOnTop(state.alwaysOnTop);
      sendStateToToolbar();
      scheduleSaveState();
    } else if (input.shift && key === 'd') {
      event.preventDefault();
      state.dnd = !state.dnd;
      sendStateToToolbar();
      scheduleSaveState();
    } else if (key === '0' && slotId) {
      event.preventDefault();
      webContents.setZoomFactor(1.0);
    } else if ((key === '=' || key === '+') && slotId) {
      event.preventDefault();
      const next = Math.min(1.5, Number((webContents.getZoomFactor() + 0.1).toFixed(2)));
      webContents.setZoomFactor(next);
    } else if (key === '-' && slotId) {
      event.preventDefault();
      const next = Math.max(0.7, Number((webContents.getZoomFactor() - 0.1).toFixed(2)));
      webContents.setZoomFactor(next);
    }
  });
}

function injectScrollOptimization(webContents) {
  webContents
    .insertCSS(`
      *, *::before, *::after {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      #pane-side, #main [role="application"], #main [data-testid="conversation-panel-messages"] {
        scroll-behavior: auto !important;
        will-change: scroll-position !important;
      }
      #pane-side [role="listitem"], #pane-side [role="row"] {
        contain: layout style paint !important;
      }
      #side img, #main img {
        content-visibility: auto !important;
        contain: layout paint !important;
      }
    `)
    .catch(() => {
      // ignore if page navigated away
    });
}

function createSlotView(slotId) {
  const partition = `persist:wa-slot-${slotId}`;
  const ses = session.fromPartition(partition);

  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = [
      'notifications',
      'media',
      'clipboard-read',
      'clipboard-sanitized-write',
      'fullscreen',
    ];
    callback(allowed.includes(permission));
  });

  const view = new WebContentsView({
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      spellcheck: true,
    },
  });

  view.webContents.setUserAgent(CHROME_UA);
  view.webContents.setZoomFactor(Number(config.zoomFactor) || 1.0);
  view.webContents.setAudioMuted(state.muted[slotId]);
  view.webContents.loadURL(WHATSAPP_URL);

  view.webContents.on('did-finish-load', () => {
    injectScrollOptimization(view.webContents);
  });

  view.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  view.webContents.on('page-title-updated', (_e, title) => {
    const prev = state.unread[slotId];
    const next = extractUnreadCount(title);
    state.unread[slotId] = next;
    sendStateToToolbar();
    if (next > prev) {
      notifySlot(slotId, 'Pesan Baru', `${next} percakapan belum dibaca`);
    }
  });

  view.webContents.on('context-menu', (_event, params) => {
    const template = [];
    if (params.selectionText) {
      template.push({ label: 'Salin', role: 'copy' });
    }
    if (params.isEditable) {
      template.push(
        { label: 'Potong', role: 'cut', enabled: params.editFlags.canCut },
        { label: 'Tempel', role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' }
      );
    }
    template.push(
      { label: 'Pilih Semua', role: 'selectAll' },
      { type: 'separator' },
      {
        label: `Muat Ulang Slot ${slotId}`,
        click: () => {
          if (!view.webContents.isDestroyed()) view.webContents.reload();
        },
      }
    );
    Menu.buildFromTemplate(template).popup({ window: mainWindow });
  });

  attachShortcuts(view.webContents, slotId);

  return view;
}

function rebuildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: `Buka ${config.appName}`,
      click: () => showMainWindow(),
    },
    { type: 'separator' },
    {
      label: 'Tampilkan Berdampingan (Ctrl+1)',
      type: 'radio',
      checked: state.layout === 'split',
      click: () => {
        state.layout = 'split';
        showMainWindow();
        updateBounds();
        sendStateToToolbar();
        scheduleSaveState();
      },
    },
    {
      label: `Fokus ${config.slot1Label} (Ctrl+2)`,
      type: 'radio',
      checked: state.layout === 'slot1',
      click: () => {
        state.layout = 'slot1';
        showMainWindow();
        updateBounds();
        sendStateToToolbar();
        scheduleSaveState();
      },
    },
    {
      label: `Fokus ${config.slot2Label} (Ctrl+3)`,
      type: 'radio',
      checked: state.layout === 'slot2',
      click: () => {
        state.layout = 'slot2';
        showMainWindow();
        updateBounds();
        sendStateToToolbar();
        scheduleSaveState();
      },
    },
    { type: 'separator' },
    {
      label: 'Mode Jangan Ganggu (DND)',
      type: 'checkbox',
      checked: state.dnd,
      click: (item) => {
        state.dnd = item.checked;
        sendStateToToolbar();
        scheduleSaveState();
      },
    },
    {
      label: 'Selalu di Atas (Pin)',
      type: 'checkbox',
      checked: state.alwaysOnTop,
      click: (item) => {
        state.alwaysOnTop = item.checked;
        if (mainWindow) mainWindow.setAlwaysOnTop(state.alwaysOnTop);
        sendStateToToolbar();
        scheduleSaveState();
      },
    },
    { type: 'separator' },
    {
      label: 'Keluar Sepenuhnya',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  const iconPath = getIconPath();
  const image = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
  tray = new Tray(image);
  tray.setToolTip(`${config.appName} — Dual WhatsApp PC`);
  rebuildTrayMenu();

  tray.on('click', () => showMainWindow());
  tray.on('double-click', () => showMainWindow());
}

function createMainWindow() {
  const bounds = savedState.bounds || {};
  mainWindow = new BaseWindow({
    width: typeof bounds.width === 'number' ? Math.max(920, bounds.width) : 1360,
    height: typeof bounds.height === 'number' ? Math.max(600, bounds.height) : 820,
    x: typeof bounds.x === 'number' ? bounds.x : undefined,
    y: typeof bounds.y === 'number' ? bounds.y : undefined,
    minWidth: 920,
    minHeight: 600,
    title: config.appName,
    icon: getIconPath(),
    alwaysOnTop: state.alwaysOnTop,
    autoHideMenuBar: true,
    backgroundColor: state.theme === 'dark' ? '#151a22' : '#f6f7f8',
  });

  if (savedState.maximized) {
    mainWindow.maximize();
  }

  toolbarView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  toolbarView.webContents.loadFile(path.join(__dirname, 'index.html'));
  attachShortcuts(toolbarView.webContents, null);

  slotViews[1] = createSlotView(1);
  slotViews[2] = createSlotView(2);

  mainWindow.contentView.addChildView(toolbarView);
  mainWindow.contentView.addChildView(slotViews[1]);
  mainWindow.contentView.addChildView(slotViews[2]);

  updateBounds();
  mainWindow.on('resize', () => {
    updateBounds();
    scheduleSaveState();
  });
  mainWindow.on('move', scheduleSaveState);
  mainWindow.on('maximize', scheduleSaveState);
  mainWindow.on('unmaximize', scheduleSaveState);
  mainWindow.on('focus', () => mainWindow.flashFrame(false));

  // Sembunyikan ke system tray alih-alih menutup sesi agar saat dibuka lagi langsung masuk chat tanpa loading ulang
  mainWindow.on('close', (event) => {
    if (config.minimizeToTray && !isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  toolbarView.webContents.on('did-finish-load', () => {
    toolbarView.webContents.send('config:init', config);
    sendStateToToolbar();
  });
}

ipcMain.on('layout:set', (_e, layout) => {
  if (['split', 'slot1', 'slot2'].includes(layout)) {
    state.layout = layout;
    updateBounds();
    sendStateToToolbar();
    rebuildTrayMenu();
    scheduleSaveState();
  }
});

ipcMain.on('layout:cycleRatio', () => {
  const idx = SPLIT_RATIOS.findIndex((r) => Math.abs(r - state.splitRatio) < 0.03);
  state.splitRatio = SPLIT_RATIOS[(idx + 1) % SPLIT_RATIOS.length];
  if (state.layout !== 'split') state.layout = 'split';
  updateBounds();
  sendStateToToolbar();
  scheduleSaveState();
});

ipcMain.on('slot:reload', (_e, slotId) => {
  if (slotViews[slotId] && !slotViews[slotId].webContents.isDestroyed()) {
    slotViews[slotId].webContents.reload();
  }
});

ipcMain.on('slot:toggleMute', (_e, slotId) => {
  state.muted[slotId] = !state.muted[slotId];
  if (slotViews[slotId] && !slotViews[slotId].webContents.isDestroyed()) {
    slotViews[slotId].webContents.setAudioMuted(state.muted[slotId]);
  }
  sendStateToToolbar();
  scheduleSaveState();
});

ipcMain.on('slot:resetSession', async (_e, slotId) => {
  const label = slotId === 1 ? config.slot1Label : config.slot2Label;
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    buttons: ['Batal', 'Keluar & Reset Sesi'],
    defaultId: 0,
    cancelId: 0,
    title: `Reset ${label}`,
    message: `Hapus sesi login untuk ${label}?`,
    detail: 'Anda perlu memindai ulang kode QR WhatsApp untuk slot ini.',
  });
  if (result.response !== 1) return;
  const ses = session.fromPartition(`persist:wa-slot-${slotId}`);
  await ses.clearStorageData();
  if (slotViews[slotId] && !slotViews[slotId].webContents.isDestroyed()) {
    slotViews[slotId].webContents.loadURL(WHATSAPP_URL);
  }
});

ipcMain.on('window:togglePin', () => {
  state.alwaysOnTop = !state.alwaysOnTop;
  mainWindow.setAlwaysOnTop(state.alwaysOnTop);
  sendStateToToolbar();
  rebuildTrayMenu();
  scheduleSaveState();
});

ipcMain.on('window:minimizeToTray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('dnd:toggle', () => {
  state.dnd = !state.dnd;
  sendStateToToolbar();
  rebuildTrayMenu();
  scheduleSaveState();
});

ipcMain.on('theme:toggle', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setBackgroundColor(state.theme === 'dark' ? '#151a22' : '#f6f7f8');
  }
  sendStateToToolbar();
  scheduleSaveState();
});

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('id.duawa.desktop');
    app.setLoginItemSettings({ openAtLogin: Boolean(config.autoStartWindows) });
  }
  createMainWindow();
  createTray();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && (!config.minimizeToTray || isQuitting)) {
    app.quit();
  }
});
