import JSZip from 'jszip';
import type { AppConfig, GeneratedFile } from '../types';

export const DEFAULT_CONFIG: AppConfig = {
  appName: 'DuaWA',
  phoneLabel: '+62 812-••••-7890',
  slot1Label: 'Slot 1 · Utama',
  slot2Label: 'Slot 2 · Cadangan',
  packageTarget: 'all',
  defaultLayout: 'split',
  splitRatio: '50-50',
  zoomPercent: 100,
  enableNotifications: true,
  enableSound: true,
  minimizeToTray: true,
  autoStartWindows: false,
  alwaysOnTop: false,
  memorySaver: true,
  hardwareAcceleration: true,
  browserChoice: 'edge',
};

function sanitizeFolderName(name: string): string {
  const cleaned = name.trim().replace(/[^a-zA-Z0-9-_]/g, '');
  return cleaned.length > 0 ? cleaned : 'DuaWA';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getRatioFraction(ratio: AppConfig['splitRatio']): number {
  if (ratio === '60-40') return 0.6;
  if (ratio === '40-60') return 0.4;
  return 0.5;
}

export function generateFiles(config: AppConfig): GeneratedFile[] {
  const safeName = sanitizeFolderName(config.appName);
  const ratioFraction = getRatioFraction(config.splitRatio);
  const zoomFactor = (config.zoomPercent / 100).toFixed(2);
  const preferredBrowser = config.browserChoice === 'chrome' ? 'chrome' : 'edge';

  const electronConfigJson = JSON.stringify(
    {
      appName: config.appName.trim() || 'DuaWA',
      phoneLabel: config.phoneLabel.trim(),
      slot1Label: config.slot1Label.trim() || 'Slot 1 · Utama',
      slot2Label: config.slot2Label.trim() || 'Slot 2 · Cadangan',
      defaultLayout: config.defaultLayout,
      splitRatio: ratioFraction,
      zoomFactor: Number(zoomFactor),
      enableNotifications: config.enableNotifications,
      enableSound: config.enableSound,
      minimizeToTray: config.minimizeToTray,
      autoStartWindows: config.autoStartWindows,
      alwaysOnTop: config.alwaysOnTop,
      memorySaver: config.memorySaver,
      hardwareAcceleration: config.hardwareAcceleration,
    },
    null,
    2
  );

  const launchBat = `@echo off
setlocal
title ${config.appName} Launcher
echo Menjalankan ${config.appName} (2 sesi WhatsApp dengan profil terpisah)...
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0Buka-DuaWA-Split.ps1"
if errorlevel 1 (
  echo.
  echo Gagal menjalankan PowerShell script. Pastikan Buka-DuaWA-Split.ps1 berada di folder yang sama.
  pause
)
endlocal
`;

  const launchPs1 = `# ${config.appName} — Launcher Ultra-Ringan Windows (Tanpa Instalasi Node.js)
# Membuka 2 instance resmi https://web.whatsapp.com dengan profil data terpisah
# sehingga 1 nomor WhatsApp yang sama dapat ditautkan 2 kali secara bersamaan.

Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinRect {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")]
  public static extern bool SetForegroundWindow(IntPtr hWnd);
}
"@

$AppName = "${safeName}"
$Preferred = "${preferredBrowser}"
$RatioLeft = ${ratioFraction.toFixed(2)}
$LayoutMode = "${config.defaultLayout}"
$BaseDir = Join-Path $env:LOCALAPPDATA $AppName
$Slot1Dir = Join-Path $BaseDir "Slot1"
$Slot2Dir = Join-Path $BaseDir "Slot2"
$WaUrl = "https://web.whatsapp.com"

New-Item -ItemType Directory -Force -Path $Slot1Dir | Out-Null
New-Item -ItemType Directory -Force -Path $Slot2Dir | Out-Null

function Find-BrowserExecutable {
  param([string]$Pref)
  $EdgePaths = @(
    "$env:ProgramFiles(x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe"
  )
  $ChromePaths = @(
    "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",
    "$env:ProgramFiles(x86)\\Google\\Chrome\\Application\\chrome.exe",
    "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe"
  )
  $Order = if ($Pref -eq "chrome") { $ChromePaths + $EdgePaths } else { $EdgePaths + $ChromePaths }
  foreach ($p in $Order) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

$BrowserExe = Find-BrowserExecutable -Pref $Preferred
if (-not $BrowserExe) {
  [System.Windows.Forms.MessageBox]::Show(
    "Microsoft Edge atau Google Chrome tidak ditemukan. Silakan instal salah satunya untuk menjalankan $AppName.",
    $AppName,
    [System.Windows.Forms.MessageBoxButtons]::OK,
    [System.Windows.Forms.MessageBoxIcon]::Error
  )
  exit 1
}

$Area = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$LeftW = [int]([math]::Floor($Area.Width * $RatioLeft))
$RightW = $Area.Width - $LeftW

$CommonArgs = @(
  "--app=$WaUrl",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-sync",
  "--disable-extensions",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding"
)

if (${config.memorySaver ? '$true' : '$false'}) {
  $CommonArgs += "--js-flags=--max-old-space-size=512"
}

$Args1 = $CommonArgs + @(
  "--user-data-dir=$Slot1Dir",
  "--window-position=$($Area.Left),$($Area.Top)",
  "--window-size=$LeftW,$($Area.Height)"
)
$Args2 = $CommonArgs + @(
  "--user-data-dir=$Slot2Dir",
  "--window-position=$($Area.Left + $LeftW),$($Area.Top)",
  "--window-size=$RightW,$($Area.Height)"
)

$Proc1 = Start-Process -FilePath $BrowserExe -ArgumentList $Args1 -PassThru
Start-Sleep -Milliseconds 650
$Proc2 = Start-Process -FilePath $BrowserExe -ArgumentList $Args2 -PassThru

# Tunggu handle jendela siap lalu atur posisi berdampingan rapi
function Wait-WindowHandle {
  param($Process, [int]$TimeoutMs = 10000)
  $Sw = [System.Diagnostics.Stopwatch]::StartNew()
  while ($Sw.ElapsedMilliseconds -lt $TimeoutMs) {
    $Process.Refresh()
    if ($Process.MainWindowHandle -ne [IntPtr]::Zero) { return $Process.MainWindowHandle }
    Start-Sleep -Milliseconds 200
  }
  return [IntPtr]::Zero
}

$H1 = Wait-WindowHandle -Process $Proc1
$H2 = Wait-WindowHandle -Process $Proc2

if ($H1 -ne [IntPtr]::Zero) {
  [WinRect]::ShowWindow($H1, 9) | Out-Null
  [WinRect]::MoveWindow($H1, $Area.Left, $Area.Top, $LeftW, $Area.Height, $true) | Out-Null
}
if ($H2 -ne [IntPtr]::Zero) {
  [WinRect]::ShowWindow($H2, 9) | Out-Null
  [WinRect]::MoveWindow($H2, $Area.Left + $LeftW, $Area.Top, $RightW, $Area.Height, $true) | Out-Null
}

if ($LayoutMode -eq "slot1" -and $H1 -ne [IntPtr]::Zero) {
  [WinRect]::SetForegroundWindow($H1) | Out-Null
} elseif ($LayoutMode -eq "slot2" -and $H2 -ne [IntPtr]::Zero) {
  [WinRect]::SetForegroundWindow($H2) | Out-Null
}
`;

  const shortcutBat = `@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "TARGET=%SCRIPT_DIR%Buka-DuaWA.bat"
set "SHORTCUT=%USERPROFILE%\\Desktop\\${config.appName}.lnk"

powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut('%SHORTCUT%'); $sc.TargetPath = '%TARGET%'; $sc.WorkingDirectory = '%SCRIPT_DIR%'; $sc.WindowStyle = 7; $sc.Description = 'Buka 2 sesi WhatsApp dengan nomor yang sama'; $sc.Save()"
echo Shortcut berhasil dibuat di Desktop: ${config.appName}
pause
endlocal
`;

  const electronPackageJson = JSON.stringify(
    {
      name: safeName.toLowerCase(),
      productName: config.appName.trim() || 'DuaWA',
      version: '1.0.0',
      description: 'Aplikasi Windows ringan untuk membuka 2 WhatsApp dengan nomor yang sama dan notifikasi real-time.',
      main: 'main.js',
      scripts: {
        start: 'electron .',
        dist: 'electron-builder --win nsis portable --publish never',
      },
      build: {
        appId: `id.duawa.${safeName.toLowerCase()}`,
        productName: config.appName.trim() || 'DuaWA',
        forceCodeSigning: false,
        directories: {
          output: 'dist',
        },
        files: ['main.js', 'preload.js', 'index.html', 'renderer.js', 'config.json', 'assets/**/*'],
        win: {
          target: [
            { target: 'nsis', arch: ['x64'] },
            { target: 'portable', arch: ['x64'] },
          ],
          icon: 'assets/icon.png',
          requestedExecutionLevel: 'asInvoker',
        },
        nsis: {
          oneClick: false,
          perMachine: false,
          allowToChangeInstallationDirectory: true,
          createDesktopShortcut: true,
          createStartMenuShortcut: true,
          shortcutName: config.appName.trim() || 'DuaWA',
          artifactName: `${safeName}-Setup.exe`,
        },
        portable: {
          artifactName: `${safeName}-Portable.exe`,
        },
      },
      devDependencies: {
        electron: '^33.2.0',
        'electron-builder': '^25.1.8',
      },
    },
    null,
    2
  );

  const electronMainJs = `const { app, BaseWindow, WebContentsView, ipcMain, Menu, Tray, Notification, nativeImage, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

const configPath = path.join(__dirname, 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

if (!config.hardwareAcceleration) {
  app.disableHardwareAcceleration();
}
if (config.memorySaver) {
  app.commandLine.appendSwitch('js-flags', '--max-old-space-size=512');
}
app.commandLine.appendSwitch('disable-background-timer-throttling');

const TOOLBAR_HEIGHT = 42;
const WHATSAPP_URL = 'https://web.whatsapp.com';
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let mainWindow = null;
let toolbarView = null;
let slotViews = { 1: null, 2: null };
let tray = null;
let isQuitting = false;

const state = {
  layout: config.defaultLayout || 'split',
  muted: { 1: false, 2: false },
  unread: { 1: 0, 2: 0 },
  alwaysOnTop: Boolean(config.alwaysOnTop),
  dnd: false,
};

// Pastikan hanya 1 instance berjalan
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function getIconPath() {
  const icon = path.join(__dirname, 'assets', 'icon.png');
  return fs.existsSync(icon) ? icon : undefined;
}

function extractUnreadCount(title) {
  const match = String(title || '').match(/\\((\\d+)\\)/);
  return match ? parseInt(match[1], 10) : 0;
}

function sendStateToToolbar() {
  if (toolbarView && !toolbarView.webContents.isDestroyed()) {
    toolbarView.webContents.send('state:update', state);
  }
  const totalUnread = state.unread[1] + state.unread[2];
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setTitle(totalUnread > 0 ? \`(\${totalUnread}) \${config.appName}\` : config.appName);
  }
  if (tray) {
    tray.setToolTip(totalUnread > 0 ? \`\${config.appName} — \${totalUnread} pesan belum dibaca\` : config.appName);
  }
}

function updateBounds() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const [width, height] = mainWindow.getContentSize();
  const bodyH = Math.max(100, height - TOOLBAR_HEIGHT);

  toolbarView.setBounds({ x: 0, y: 0, width, height: TOOLBAR_HEIGHT });

  if (state.layout === 'split') {
    const splitX = Math.floor(width * (config.splitRatio || 0.5));
    slotViews[1].setVisible(true);
    slotViews[2].setVisible(true);
    slotViews[1].setBounds({ x: 0, y: TOOLBAR_HEIGHT, width: splitX - 1, height: bodyH });
    slotViews[2].setBounds({ x: splitX, y: TOOLBAR_HEIGHT, width: width - splitX, height: bodyH });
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
    title: \`\${slotName} · \${title}\`,
    body: body || 'Pesan baru diterima di WhatsApp',
    silent: !config.enableSound,
    icon: getIconPath(),
  });
  n.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      state.layout = slotId === 1 ? 'slot1' : 'slot2';
      updateBounds();
      sendStateToToolbar();
    }
  });
  n.show();
  if (mainWindow && !mainWindow.isFocused()) {
    mainWindow.flashFrame(true);
  }
}

function createSlotView(slotId) {
  const partition = \`persist:wa-slot-\${slotId}\`;
  const ses = session.fromPartition(partition);

  // Izinkan notifikasi real-time, media, dan clipboard untuk Reply/Copy di WhatsApp Web
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = ['notifications', 'media', 'clipboard-read', 'clipboard-sanitized-write'];
    callback(allowed.includes(permission));
  });

  const view = new WebContentsView({
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: Boolean(config.memorySaver),
      spellcheck: true,
    },
  });

  view.webContents.setUserAgent(CHROME_UA);
  view.webContents.setZoomFactor(config.zoomFactor || 1.0);
  view.webContents.loadURL(WHATSAPP_URL);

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
      notifySlot(slotId, 'Pesan Baru', \`\${next} percakapan belum dibaca\`);
    }
  });

  // Pertahankan menu klik kanan native (Salin, Tempel, Potong, Pilih Semua)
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
    template.push({ label: 'Pilih Semua', role: 'selectAll' });
    if (template.length > 0) {
      Menu.buildFromTemplate(template).popup({ window: mainWindow });
    }
  });

  return view;
}

function createTray() {
  const iconPath = getIconPath();
  const image = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
  tray = new Tray(image);
  tray.setToolTip(config.appName);

  const menu = Menu.buildFromTemplate([
    {
      label: \`Buka \${config.appName}\`,
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Tampilkan Berdampingan',
      click: () => {
        state.layout = 'split';
        mainWindow.show();
        updateBounds();
        sendStateToToolbar();
      },
    },
    {
      label: \`Fokus \${config.slot1Label}\`,
      click: () => {
        state.layout = 'slot1';
        mainWindow.show();
        updateBounds();
        sendStateToToolbar();
      },
    },
    {
      label: \`Fokus \${config.slot2Label}\`,
      click: () => {
        state.layout = 'slot2';
        mainWindow.show();
        updateBounds();
        sendStateToToolbar();
      },
    },
    {
      label: 'Mode Jangan Ganggu',
      type: 'checkbox',
      checked: state.dnd,
      click: (item) => {
        state.dnd = item.checked;
        sendStateToToolbar();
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
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createMainWindow() {
  mainWindow = new BaseWindow({
    width: 1360,
    height: 820,
    minWidth: 920,
    minHeight: 600,
    title: config.appName,
    icon: getIconPath(),
    alwaysOnTop: state.alwaysOnTop,
    autoHideMenuBar: true,
    backgroundColor: '#f6f7f8',
  });

  toolbarView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  toolbarView.webContents.loadFile(path.join(__dirname, 'index.html'));

  slotViews[1] = createSlotView(1);
  slotViews[2] = createSlotView(2);

  mainWindow.contentView.addChildView(toolbarView);
  mainWindow.contentView.addChildView(slotViews[1]);
  mainWindow.contentView.addChildView(slotViews[2]);

  updateBounds();
  mainWindow.on('resize', updateBounds);
  mainWindow.on('focus', () => mainWindow.flashFrame(false));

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
  }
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
});

ipcMain.on('slot:resetSession', async (_e, slotId) => {
  const ses = session.fromPartition(\`persist:wa-slot-\${slotId}\`);
  await ses.clearStorageData();
  if (slotViews[slotId] && !slotViews[slotId].webContents.isDestroyed()) {
    slotViews[slotId].webContents.loadURL(WHATSAPP_URL);
  }
});

ipcMain.on('window:togglePin', () => {
  state.alwaysOnTop = !state.alwaysOnTop;
  mainWindow.setAlwaysOnTop(state.alwaysOnTop);
  sendStateToToolbar();
});

ipcMain.on('window:minimizeToTray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('dnd:toggle', () => {
  state.dnd = !state.dnd;
  sendStateToToolbar();
});

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId(\`id.duawa.\${config.appName}\`);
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
`;

  const electronPreloadJs = `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('duawa', {
  setLayout: (layout) => ipcRenderer.send('layout:set', layout),
  reloadSlot: (slotId) => ipcRenderer.send('slot:reload', slotId),
  toggleMute: (slotId) => ipcRenderer.send('slot:toggleMute', slotId),
  resetSession: (slotId) => ipcRenderer.send('slot:resetSession', slotId),
  togglePin: () => ipcRenderer.send('window:togglePin'),
  minimizeToTray: () => ipcRenderer.send('window:minimizeToTray'),
  toggleDnd: () => ipcRenderer.send('dnd:toggle'),
  onConfig: (cb) => ipcRenderer.on('config:init', (_e, cfg) => cb(cfg)),
  onState: (cb) => ipcRenderer.on('state:update', (_e, st) => cb(st)),
});
`;

  const electronHtml = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${config.appName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Segoe UI", system-ui, sans-serif;
      background: #f6f7f8;
      color: #111820;
      height: 42px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 12px;
      border-bottom: 1px solid #e2e6ea;
      user-select: none;
    }
    .group { display: flex; align-items: center; gap: 6px; }
    .brand { font-weight: 700; font-size: 13px; margin-right: 8px; }
    .seg { display: flex; background: #e9ecef; border-radius: 6px; padding: 2px; gap: 2px; }
    button {
      border: 0;
      background: transparent;
      color: #334155;
      font-size: 12px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 5px;
      cursor: pointer;
      white-space: nowrap;
    }
    button:hover { background: rgba(15, 122, 83, 0.08); color: #0f7a53; }
    button.active { background: #ffffff; color: #0f7a53; box-shadow: 0 1px 2px rgba(0,0,0,0.08); }
    .count { font-variant-numeric: tabular-nums; margin-left: 4px; color: #0f7a53; font-weight: 700; }
    .sep { width: 1px; height: 18px; background: #d5dbe2; margin: 0 4px; }
  </style>
</head>
<body>
  <div class="group">
    <span class="brand" id="app-name">${config.appName}</span>
    <div class="seg">
      <button id="btn-split" class="active">Berdampingan</button>
      <button id="btn-slot1"><span id="lbl-slot1">${config.slot1Label}</span><span class="count" id="cnt-1"></span></button>
      <button id="btn-slot2"><span id="lbl-slot2">${config.slot2Label}</span><span class="count" id="cnt-2"></span></button>
    </div>
  </div>
  <div class="group">
    <button id="btn-mute1" title="Senyapkan suara Slot 1">Suara 1</button>
    <button id="btn-mute2" title="Senyapkan suara Slot 2">Suara 2</button>
    <button id="btn-reload1" title="Muat ulang Slot 1">Muat 1</button>
    <button id="btn-reload2" title="Muat ulang Slot 2">Muat 2</button>
    <span class="sep"></span>
    <button id="btn-dnd">Notifikasi</button>
    <button id="btn-pin">Sematkan</button>
    <button id="btn-tray">Ke Tray</button>
  </div>
  <script src="renderer.js"></script>
</body>
</html>
`;

  const electronRendererJs = `const el = (id) => document.getElementById(id);

el('btn-split').onclick = () => window.duawa.setLayout('split');
el('btn-slot1').onclick = () => window.duawa.setLayout('slot1');
el('btn-slot2').onclick = () => window.duawa.setLayout('slot2');
el('btn-mute1').onclick = () => window.duawa.toggleMute(1);
el('btn-mute2').onclick = () => window.duawa.toggleMute(2);
el('btn-reload1').onclick = () => window.duawa.reloadSlot(1);
el('btn-reload2').onclick = () => window.duawa.reloadSlot(2);
el('btn-dnd').onclick = () => window.duawa.toggleDnd();
el('btn-pin').onclick = () => window.duawa.togglePin();
el('btn-tray').onclick = () => window.duawa.minimizeToTray();

window.duawa.onConfig((cfg) => {
  el('app-name').textContent = cfg.appName;
  el('lbl-slot1').textContent = cfg.slot1Label;
  el('lbl-slot2').textContent = cfg.slot2Label;
});

window.duawa.onState((st) => {
  el('btn-split').classList.toggle('active', st.layout === 'split');
  el('btn-slot1').classList.toggle('active', st.layout === 'slot1');
  el('btn-slot2').classList.toggle('active', st.layout === 'slot2');
  el('cnt-1').textContent = st.unread[1] > 0 ? \` (\${st.unread[1]})\` : '';
  el('cnt-2').textContent = st.unread[2] > 0 ? \` (\${st.unread[2]})\` : '';
  el('btn-mute1').textContent = st.muted[1] ? 'Senyap 1' : 'Suara 1';
  el('btn-mute2').textContent = st.muted[2] ? 'Senyap 2' : 'Suara 2';
  el('btn-dnd').textContent = st.dnd ? 'DND Aktif' : 'Notifikasi';
  el('btn-pin').classList.toggle('active', st.alwaysOnTop);
});
`;

  const buildExeBat = `@echo off
setlocal
title Build ${config.appName} (.exe)
echo Memeriksa Node.js...
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh terlebih dahulu dari https://nodejs.org (versi LTS).
  pause
  exit /b 1
)
echo Menginstal dependensi Electron...
call npm install
if errorlevel 1 (
  echo Gagal menginstal dependensi.
  pause
  exit /b 1
)
echo Membuat file installer Windows (.exe) di folder dist...
call npm run dist
echo.
echo Selesai! Periksa folder "dist" untuk file Setup dan Portable .exe.
pause
endlocal
`;

  const androidSettingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${safeName}"
include(":app")
`;

  const androidRootBuildGradle = `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`;

  const androidGradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const androidStringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(config.appName.trim() || 'DuaWA')}</string>
</resources>
`;

  const androidLauncherIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="256"
    android:viewportHeight="256">
    <path
        android:fillColor="#0F7A53"
        android:pathData="M56,0h144a56,56 0 0 1 56,56v144a56,56 0 0 1 -56,56h-144a56,56 0 0 1 -56,-56v-144a56,56 0 0 1 56,-56z" />
    <path
        android:fillColor="#00000000"
        android:strokeColor="#80FFFFFF"
        android:strokeWidth="12"
        android:pathData="M68,54h72a14,14 0 0 1 14,14v72a14,14 0 0 1 -14,14h-72a14,14 0 0 1 -14,-14v-72a14,14 0 0 1 14,-14z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M116,102h72a14,14 0 0 1 14,14v72a14,14 0 0 1 -14,14h-72a14,14 0 0 1 -14,-14v-72a14,14 0 0 1 14,-14z" />
</vector>
`;

  const androidReloadIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M17.65,6.35A7.958,7.958 0,0 0,12 4c-4.42,0 -7.99,3.58 -7.99,8s3.57,8 7.99,8c3.73,0 6.84,-2.55 7.73,-6h-2.08A5.99,5.99 0,0 1,12 18c-3.31,0 -6,-2.69 -6,-6s2.69,-6 6,-6c1.66,0 3.14,0.69 4.22,1.78L13,11h7V4l-2.35,2.35z" />
</vector>
`;

  const androidReloadBgXml = `<?xml version="1.0" encoding="utf-8"?>
<ripple xmlns:android="http://schemas.android.com/apk/res/android"
    android:color="#40FFFFFF">
    <item>
        <shape android:shape="oval">
            <solid android:color="#B81F2C34" />
            <stroke
                android:width="1dp"
                android:color="#44FFFFFF" />
        </shape>
    </item>
</ripple>
`;

  const androidMobileViewJs = `(function () {
  if (window.__duawaMobileInit) {
    if (window.__duawaUpdateMobileLayout) {
      window.__duawaUpdateMobileLayout(true);
    }
    return;
  }
  window.__duawaMobileInit = true;

  var viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) {
    viewport = document.createElement('meta');
    viewport.name = 'viewport';
    document.head.appendChild(viewport);
  }
  viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes';

  var styleId = 'duawa-mobile-style';
  if (!document.getElementById(styleId)) {
    var style = document.createElement('style');
    style.id = styleId;
    style.textContent = [
      'html, body, #app {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  overflow-x: hidden !important;',
      '  overscroll-behavior-y: contain !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  scroll-behavior: auto !important;',
      '}',
      'button, a, [role="listitem"], [role="row"], [role="gridcell"], [role="tab"] {',
      '  touch-action: manipulation !important;',
      '}',
      '*, *::before, *::after {',
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '}',
      '#pane-side, #main [role="application"], #main [data-testid="conversation-panel-messages"] {',
      '  -webkit-overflow-scrolling: touch !important;',
      '  scroll-behavior: auto !important;',
      '  overscroll-behavior: contain !important;',
      '  will-change: scroll-position !important;',
      '  transform: translateZ(0) !important;',
      '  contain: strict !important;',
      '}',
      '#pane-side [role="listitem"], #pane-side [role="row"] {',
      '  contain: layout style paint !important;',
      '}',
      '#main [role="row"], #main .message-in, #main .message-out {',
      '  contain: layout style !important;',
      '}',
      '#side img, #main img {',
      '  content-visibility: auto !important;',
      '  contain: layout paint !important;',
      '  transition: none !important;',
      '}',
      'body.duawa-scrolling #pane-side *, body.duawa-scrolling #main * {',
      '  transition: none !important;',
      '  animation: none !important;',
      '}',
      'body.duawa-scrolling #side img, body.duawa-scrolling #main img, body.duawa-scrolling #main video {',
      '  pointer-events: none !important;',
      '}',
      '[data-duawa-root="1"] {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  height: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-flex-root="1"] {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  grid-template-columns: 100% !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  overflow-x: hidden !important;',
      '}',
      '[data-duawa-pane="hidden"], [data-duawa-rail="1"] {',
      '  display: none !important;',
      '  width: 0 !important;',
      '  min-width: 0 !important;',
      '  max-width: 0 !important;',
      '  flex: 0 0 0% !important;',
      '}',
      '[data-duawa-pane="active"], [data-duawa-active-chain="1"] {',
      '  display: flex !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 0 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#side, #main {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 0 100% !important;',
      '  overflow-x: hidden !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#side ::-webkit-scrollbar, #main ::-webkit-scrollbar {',
      '  width: 0px !important;',
      '  height: 0px !important;',
      '  display: none !important;',
      '}',
      '#side header, #main header {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-height: 48px !important;',
      '  padding-left: 12px !important;',
      '  padding-right: 46px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#side [role="listitem"], #side [role="row"] {',
      '  padding-left: 4px !important;',
      '  padding-right: 6px !important;',
      '}',
      '#main .copyable-text, #main [data-pre-plain-text] {',
      '  overflow-wrap: anywhere !important;',
      '  word-break: break-word !important;',
      '}',
      'body.duawa-in-chat #main footer {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  padding: 4px 6px !important;',
      '  box-sizing: border-box !important;',
      '}',
      'body.duawa-login-mode #app > div,',
      'body.duawa-login-mode .landing-wrapper,',
      'body.duawa-login-mode .landing-main {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '  overflow-x: hidden !important;',
      '}',
      'body.duawa-login-mode [class*="landing"] {',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  padding-left: 12px !important;',
      '  padding-right: 12px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#duawa-profile-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  width: 32px !important;',
      '  height: 32px !important;',
      '  min-width: 32px !important;',
      '  margin-left: 4px !important;',
      '  margin-right: 4px !important;',
      '  padding: 0 !important;',
      '  border: 1.5px solid rgba(128,128,128,0.38) !important;',
      '  border-radius: 50% !important;',
      '  background: rgba(128,128,128,0.14) !important;',
      '  color: inherit !important;',
      '  overflow: hidden !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  -webkit-tap-highlight-color: rgba(128,128,128,0.22) !important;',
      '}',
      '#duawa-profile-btn:active {',
      '  opacity: 0.72 !important;',
      '}',
      '#duawa-profile-btn img {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '}',
      '#duawa-mobile-back {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  width: 32px !important;',
      '  height: 32px !important;',
      '  min-width: 32px !important;',
      '  margin-right: 6px !important;',
      '  margin-left: -4px !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  color: inherit !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  -webkit-tap-highlight-color: rgba(128,128,128,0.22) !important;',
      '}',
      '#duawa-mobile-back:active {',
      '  background: rgba(128,128,128,0.22) !important;',
      '}'
    ].join('\\n');
    document.head.appendChild(style);
  }

  var forceList = false;
  var profileOpen = false;
  var isScrolling = false;
  var scrollIdleTimer = null;
  var mutationTimer = null;
  var pendingForce = false;
  var lastLayoutKey = '';
  var savedRailEl = null;

  function markImageAttrs(img) {
    if (!img || img.nodeType !== 1 || img.tagName !== 'IMG') return;
    if (img.getAttribute('data-duawa-opt') === '1') return;
    img.setAttribute('data-duawa-opt', '1');
    img.setAttribute('decoding', 'async');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('fetchpriority', 'low');
  }

  function optimizeImagesInNode(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.tagName === 'IMG') {
      markImageAttrs(root);
      return;
    }
    if (!root.querySelectorAll) return;
    var imgs = root.querySelectorAll('img:not([data-duawa-opt="1"])');
    for (var i = 0; i < imgs.length; i++) {
      markImageAttrs(imgs[i]);
    }
  }

  function onAnyScroll() {
    if (!isScrolling) {
      isScrolling = true;
      document.body.classList.add('duawa-scrolling');
    }
    if (scrollIdleTimer) {
      clearTimeout(scrollIdleTimer);
    }
    scrollIdleTimer = setTimeout(function () {
      isScrolling = false;
      document.body.classList.remove('duawa-scrolling');
      optimizeImagesInNode(document);
      if (pendingForce) {
        updateLayout(true);
      }
    }, 150);
  }

  document.addEventListener('scroll', onAnyScroll, { capture: true, passive: true });
  document.addEventListener('touchmove', onAnyScroll, { capture: true, passive: true });

  function clearMarkers() {
    var marked = document.querySelectorAll('[data-duawa-pane], [data-duawa-root], [data-duawa-flex-root], [data-duawa-rail], [data-duawa-active-chain]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute('data-duawa-pane');
      marked[i].removeAttribute('data-duawa-root');
      marked[i].removeAttribute('data-duawa-flex-root');
      marked[i].removeAttribute('data-duawa-rail');
      marked[i].removeAttribute('data-duawa-active-chain');
    }
  }

  function isOverlay(el) {
    if (!el || el.nodeType !== 1) return true;
    var role = el.getAttribute('role');
    if (role === 'dialog' || role === 'menu' || role === 'tooltip') return true;
    var pos = window.getComputedStyle(el).position;
    if (pos === 'fixed' || pos === 'absolute') return true;
    return false;
  }

  function isEmptyPane(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.id === 'main' || el.id === 'side') return false;
    if (el.querySelector('#main, #side')) return false;
    var txt = (el.textContent || '').trim();
    if (txt.length > 0) return false;
    if (el.querySelector('button, input, textarea, [contenteditable="true"], img, video, canvas, svg')) {
      return false;
    }
    return true;
  }

  function findLayoutRootAndPanes(sideEl, mainEl) {
    var node = sideEl;
    while (node && node.parentElement && node.parentElement !== document.body && node.parentElement.id !== 'app') {
      var parent = node.parentElement;
      if (mainEl && parent.contains(mainEl)) {
        return { root: parent, sidePane: node };
      }
      var kids = [];
      for (var i = 0; i < parent.children.length; i++) {
        var c = parent.children[i];
        if (!isOverlay(c)) kids.push(c);
      }
      if (!mainEl && kids.length >= 2) {
        var hasSubstantialSibling = false;
        for (var j = 0; j < kids.length; j++) {
          if (kids[j] !== node && kids[j].tagName !== 'HEADER') {
            var rect = kids[j].getBoundingClientRect();
            if (rect.width >= 100 || kids[j].children.length > 0) {
              hasSubstantialSibling = true;
              break;
            }
          }
        }
        if (hasSubstantialSibling) {
          return { root: parent, sidePane: node };
        }
      }
      node = parent;
    }
    return null;
  }

  function findRailProfileButton() {
    var scope = savedRailEl || document.querySelector('[data-duawa-rail="1"]');
    var candidates = [];
    if (scope) {
      candidates = scope.querySelectorAll('button, [role="button"]');
    }
    if (!candidates || candidates.length === 0) {
      var headers = document.querySelectorAll('header');
      for (var h = 0; h < headers.length; h++) {
        var hdr = headers[h];
        if (!hdr.closest('#side') && !hdr.closest('#main')) {
          candidates = hdr.querySelectorAll('button, [role="button"]');
          if (candidates.length > 0) break;
        }
      }
    }
    if (!candidates || candidates.length === 0) return null;

    for (var i = 0; i < candidates.length; i++) {
      var b = candidates[i];
      var lbl = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
      if (lbl.indexOf('profil') !== -1 || lbl.indexOf('profile') !== -1) {
        return b;
      }
    }
    for (var j = candidates.length - 1; j >= 0; j--) {
      if (candidates[j].querySelector('img')) {
        return candidates[j];
      }
    }
    return null;
  }

  function syncProfileButtonAvatar(btn) {
    var railBtn = findRailProfileButton();
    var railImg = railBtn ? railBtn.querySelector('img') : null;
    var src = railImg && railImg.getAttribute('src');
    var existingImg = btn.querySelector('img');
    if (src) {
      if (!existingImg || existingImg.getAttribute('src') !== src) {
        btn.innerHTML = '';
        var im = document.createElement('img');
        im.src = src;
        im.alt = 'Profil';
        im.setAttribute('decoding', 'async');
        btn.appendChild(im);
      }
    } else if (!btn.querySelector('svg')) {
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"></path></svg>';
    }
  }

  function ensureProfileButton(sideEl) {
    if (!sideEl) return;
    var header = sideEl.querySelector('header');
    if (!header) return;

    var existing = document.getElementById('duawa-profile-btn');
    if (existing && header.contains(existing)) {
      syncProfileButtonAvatar(existing);
      return;
    }
    if (existing && existing.parentElement) {
      existing.parentElement.removeChild(existing);
    }

    var btn = document.createElement('button');
    btn.id = 'duawa-profile-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Buka halaman profil');
    btn.title = 'Profil';
    syncProfileButtonAvatar(btn);

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var target = findRailProfileButton();
      if (target) {
        profileOpen = true;
        forceList = true;
        target.click();
        setTimeout(function () { updateLayout(true); }, 60);
        setTimeout(function () { updateLayout(true); }, 220);
      } else {
        var hdrBtns = header.querySelectorAll('button, [role="button"]');
        for (var i = 0; i < hdrBtns.length; i++) {
          var lbl = ((hdrBtns[i].getAttribute('aria-label') || '') + ' ' + (hdrBtns[i].getAttribute('title') || '')).toLowerCase();
          if (lbl.indexOf('menu') !== -1 || lbl.indexOf('lainnya') !== -1 || lbl.indexOf('more') !== -1) {
            hdrBtns[i].click();
            break;
          }
        }
      }
    }, true);

    var newChatBtn = null;
    var hdrButtons = header.querySelectorAll('button, [role="button"]');
    for (var i = 0; i < hdrButtons.length; i++) {
      var b = hdrButtons[i];
      var lbl = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
      if (lbl.indexOf('chat baru') !== -1 || lbl.indexOf('obrolan baru') !== -1 || lbl.indexOf('new chat') !== -1) {
        newChatBtn = b;
        break;
      }
    }

    if (newChatBtn && newChatBtn.parentElement) {
      var anchor = newChatBtn;
      if (anchor.parentElement.parentElement && anchor.parentElement.children.length === 1 && anchor.parentElement !== header) {
        anchor = anchor.parentElement;
      }
      anchor.parentElement.insertBefore(btn, anchor.nextSibling);
    } else if (hdrButtons.length > 0 && hdrButtons[hdrButtons.length - 1].parentElement) {
      var last = hdrButtons[hdrButtons.length - 1];
      last.parentElement.appendChild(btn);
    } else {
      header.appendChild(btn);
    }
  }

  function ensureBackButton(mainEl) {
    if (!mainEl) return;
    var header = mainEl.querySelector('header');
    if (!header) return;
    if (document.getElementById('duawa-mobile-back')) return;

    var btn = document.createElement('button');
    btn.id = 'duawa-mobile-back';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Kembali ke daftar chat');
    btn.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"></path><path d="M12 19l-7-7 7-7"></path></svg>';
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      window.__duawaCloseChat();
    }, true);
    header.insertBefore(btn, header.firstChild);
  }

  function updateLayout(force) {
    if (isScrolling && !force) {
      pendingForce = true;
      return;
    }
    pendingForce = false;

    var sideEl = document.getElementById('side');
    var mainEl = document.getElementById('main');

    if (!sideEl && !mainEl) {
      var loginKey = 'login';
      if (!force && lastLayoutKey === loginKey) return;
      lastLayoutKey = loginKey;
      clearMarkers();
      document.body.classList.remove('duawa-in-chat');
      document.body.classList.add('duawa-login-mode');
      forceList = false;
      profileOpen = false;
      return;
    }

    var inChat = !forceList && !!mainEl;
    if (!mainEl) {
      forceList = false;
      inChat = false;
    }

    var hasFlexRoot = !!document.querySelector('[data-duawa-flex-root="1"]');
    var hasBack = !inChat || !!document.getElementById('duawa-mobile-back');
    var hasProfile = !sideEl || !!document.getElementById('duawa-profile-btn');
    var nextKey = (sideEl ? 'S' : '-') + (mainEl ? 'M' : '-') + (inChat ? 'C' : 'L') + (profileOpen ? 'P' : '-') + '|' + (mainEl && mainEl.parentElement ? mainEl.parentElement.children.length : 0);

    if (!force && nextKey === lastLayoutKey && hasFlexRoot && hasBack && hasProfile) {
      return;
    }
    lastLayoutKey = nextKey;

    document.body.classList.remove('duawa-login-mode');
    clearMarkers();

    if (inChat) {
      document.body.classList.add('duawa-in-chat');
      ensureBackButton(mainEl);
      profileOpen = false;
    } else {
      document.body.classList.remove('duawa-in-chat');
    }

    if (sideEl) {
      ensureProfileButton(sideEl);
      var info = findLayoutRootAndPanes(sideEl, mainEl);
      if (info && info.root && info.sidePane) {
        var root = info.root;
        root.setAttribute('data-duawa-root', '1');
        root.setAttribute('data-duawa-flex-root', '1');

        var anc = root.parentElement;
        while (anc && anc !== document.body) {
          anc.setAttribute('data-duawa-root', '1');
          anc = anc.parentElement;
        }

        var activeMainChild = null;
        var profileDrawerChild = null;
        for (var i = 0; i < root.children.length; i++) {
          var child = root.children[i];
          if (isOverlay(child)) continue;

          if (child === info.sidePane) {
            child.setAttribute('data-duawa-pane', inChat ? 'hidden' : 'active');
          } else if (mainEl && child.contains(mainEl)) {
            activeMainChild = child;
            child.setAttribute('data-duawa-pane', inChat ? 'active' : 'hidden');
          } else if (child.tagName === 'HEADER') {
            savedRailEl = child;
            child.setAttribute('data-duawa-rail', '1');
          } else {
            var w = child.getBoundingClientRect().width;
            var looksLikeRail = w > 0 && w <= 88 && child.querySelectorAll('button').length >= 2;
            if (looksLikeRail) {
              savedRailEl = child;
              child.setAttribute('data-duawa-rail', '1');
            } else if (!inChat && profileOpen && !isEmptyPane(child) && child.querySelector('[aria-label*="Kembali" i], [aria-label*="Back" i], [aria-label*="Profil" i], [aria-label*="Profile" i]')) {
              profileDrawerChild = child;
              child.setAttribute('data-duawa-pane', 'active');
            } else {
              child.setAttribute('data-duawa-pane', 'hidden');
            }
          }
        }

        if (profileDrawerChild) {
          info.sidePane.setAttribute('data-duawa-pane', 'hidden');
        }

        if (inChat && mainEl && activeMainChild) {
          var cur = mainEl;
          while (cur && cur !== root) {
            cur.setAttribute('data-duawa-active-chain', '1');
            var p = cur.parentElement;
            if (p && p !== root) {
              for (var k = 0; k < p.children.length; k++) {
                var sib = p.children[k];
                if (sib !== cur && !isOverlay(sib) && isEmptyPane(sib)) {
                  sib.setAttribute('data-duawa-pane', 'hidden');
                }
              }
            }
            cur = p;
          }
        }
      }
    }
  }

  function scheduleUpdate(force) {
    if (isScrolling && !force) {
      pendingForce = true;
      return;
    }
    if (mutationTimer) return;
    mutationTimer = setTimeout(function () {
      mutationTimer = null;
      updateLayout(!!force);
    }, 90);
  }

  window.__duawaUpdateMobileLayout = function (force) {
    updateLayout(!!force);
  };

  window.__duawaCloseChat = function () {
    if (profileOpen) {
      profileOpen = false;
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
      updateLayout(true);
      return true;
    }
    var mainEl = document.getElementById('main');
    if (document.body.classList.contains('duawa-in-chat') || (mainEl && !forceList)) {
      forceList = true;
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
      updateLayout(true);
      return true;
    }
    return false;
  };

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    if (profileOpen && target.closest('[aria-label*="Kembali" i], [aria-label*="Back" i]')) {
      profileOpen = false;
      setTimeout(function () { updateLayout(true); }, 60);
      return;
    }

    var sideEl = document.getElementById('side');
    if (!sideEl || !sideEl.contains(target)) return;
    if (target.closest('header, input, textarea, [contenteditable="true"], [role="tab"]')) return;

    var row = target.closest('[role="listitem"], [role="row"], [role="gridcell"]');
    if (row) {
      forceList = false;
      profileOpen = false;
      setTimeout(function () { updateLayout(true); }, 60);
      setTimeout(function () { updateLayout(true); }, 220);
    }
  }, true);

  var observer = new MutationObserver(function (mutations) {
    var structuralChange = false;
    for (var i = 0; i < mutations.length; i++) {
      var added = mutations[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (n.nodeType !== 1) continue;
        if (n.tagName === 'IMG') {
          markImageAttrs(n);
          continue;
        }
        optimizeImagesInNode(n);
        if (n.id === 'side' || n.id === 'main' || (n.querySelector && n.querySelector('#side, #main'))) {
          structuralChange = true;
        }
      }
    }
    if (structuralChange) {
      scheduleUpdate(false);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('resize', function () {
    updateLayout(true);
  });

  optimizeImagesInNode(document);
  updateLayout(true);
})();
`;

  const androidBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "id.duawa.${safeName.toLowerCase()}"
    compileSdk = 35

    defaultConfig {
        applicationId = "id.duawa.${safeName.toLowerCase()}"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    val customDebugKeystore = System.getenv("DUAWA_KEYSTORE_PATH")?.let { file(it) }
    signingConfigs {
        getByName("debug") {
            if (customDebugKeystore != null && customDebugKeystore.exists()) {
                storeFile = customDebugKeystore
                storePassword = System.getenv("DUAWA_KEYSTORE_PASS") ?: "android"
                keyAlias = System.getenv("DUAWA_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword = System.getenv("DUAWA_KEY_PASS") ?: "android"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        viewBinding = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
`;

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@drawable/ic_launcher"
        android:roundIcon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.AppCompat.DayNight.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:alwaysRetainTaskState="true"
            android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|keyboard|keyboardHidden|uiMode|density|fontScale"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const androidLayoutXml = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/rootLayout"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:background="#FFFFFF">

    <LinearLayout
        android:id="@+id/webContainer"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:background="#F6F7F8"
        android:orientation="vertical" />
</LinearLayout>
`;

  const androidMainActivityKt = `package id.duawa.${safeName.toLowerCase()}

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * ${config.appName} Android — Antarmuka bersih tanpa toolbar maupun bar bawah:
 * langsung menampilkan 2 layar WhatsApp Web secara split atas-bawah.
 * Slot 1 memakai profil default dan Slot 2 memakai profil terisolasi
 * (Multi-Profile WebView) agar keduanya bisa dibuka bersamaan tanpa
 * bentrok "WhatsApp sedang terbuka di jendela lain".
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot2ProfileName = "slot2"
    private val slot1Label = "Slot 1 · Atas"
    private val slot2Label = "Slot 2 · Bawah"
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var rootLayout: LinearLayout
    private lateinit var webContainer: LinearLayout
    private lateinit var webSlot1: WebView
    private lateinit var webSlot2: WebView
    private var slot2CookieManager: CookieManager? = null
    private var lastTouchedSlotId: Int = 1

    private val mobileViewScript: String by lazy {
        assets.open("mobile_view.js").bufferedReader().use { it.readText() }
    }

    private val lastUnread = mutableMapOf(1 to 0, 2 to 0)
    private val unreadRegex = Regex("\\\\((\\\\d+)\\\\)")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        rootLayout = findViewById(R.id.rootLayout)
        webContainer = findViewById(R.id.webContainer)

        setupSystemBarInsets()
        createNotificationChannel()
        requestNotificationPermission()

        webContainer.orientation = LinearLayout.VERTICAL
        webSlot1 = createSlotWebView(slotId = 1)
        val divider = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                (2 * resources.displayMetrics.density).toInt().coerceAtLeast(2)
            )
            setBackgroundColor(Color.parseColor("#CBD3DB"))
        }
        webSlot2 = createSlotWebView(slotId = 2)

        webContainer.addView(createSlotContainer(slotId = 1, webView = webSlot1))
        webContainer.addView(divider)
        webContainer.addView(createSlotContainer(slotId = 2, webView = webSlot2))

        // Muat URL hanya jika belum ada state tersimpan agar tidak reload saat dibuka kembali
        val slot1State = savedInstanceState?.getBundle("webview_slot_1")
        val slot2State = savedInstanceState?.getBundle("webview_slot_2")
        lastTouchedSlotId = savedInstanceState?.getInt("last_touched_slot", 1) ?: 1

        if (slot1State == null || webSlot1.restoreState(slot1State) == null) {
            webSlot1.loadUrl(waUrl)
        }
        if (slot2State == null || webSlot2.restoreState(slot2State) == null) {
            webSlot2.loadUrl(waUrl)
        }

        // Saat tidak berada di dalam chat, kirim aplikasi ke latar belakang agar sesi chat tetap terbuka tanpa refresh
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val primary = if (lastTouchedSlotId == 2) webSlot2 else webSlot1
                val secondary = if (lastTouchedSlotId == 2) webSlot1 else webSlot2
                primary.evaluateJavascript("(function(){return window.__duawaCloseChat ? window.__duawaCloseChat() : false;})()") { res ->
                    if (res == "true") return@evaluateJavascript
                    secondary.evaluateJavascript("(function(){return window.__duawaCloseChat ? window.__duawaCloseChat() : false;})()") { res2 ->
                        if (res2 != "true") {
                            moveTaskToBack(true)
                        }
                    }
                }
            }
        })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webSlot1.isInitialized) {
            val slot1State = Bundle()
            webSlot1.saveState(slot1State)
            outState.putBundle("webview_slot_1", slot1State)
        }
        if (::webSlot2.isInitialized) {
            val slot2State = Bundle()
            webSlot2.saveState(slot2State)
            outState.putBundle("webview_slot_2", slot2State)
        }
        outState.putInt("last_touched_slot", lastTouchedSlotId)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
        slot2CookieManager?.flush()
    }

    private fun createSlotContainer(slotId: Int, webView: WebView): FrameLayout {
        val density = resources.displayMetrics.density
        val buttonSize = (30 * density).toInt()
        val buttonMargin = (8 * density).toInt()
        val buttonPadding = (6 * density).toInt()

        val container = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        val reloadButton = ImageButton(this).apply {
            layoutParams = FrameLayout.LayoutParams(buttonSize, buttonSize).apply {
                gravity = Gravity.TOP or Gravity.END
                topMargin = buttonMargin
                marginEnd = buttonMargin
            }
            setImageResource(R.drawable.ic_reload)
            setBackgroundResource(R.drawable.bg_reload_button)
            scaleType = ImageView.ScaleType.FIT_CENTER
            setPadding(buttonPadding, buttonPadding, buttonPadding, buttonPadding)
            alpha = 0.72f
            elevation = 4 * density
            contentDescription = "Mulai ulang layar $slotId"
            setOnClickListener { view ->
                view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                view.animate().cancel()
                view.animate().rotationBy(360f).setDuration(420).start()
                if (webView.url.isNullOrBlank()) {
                    webView.loadUrl(waUrl)
                } else {
                    webView.reload()
                }
            }
        }

        container.addView(webView)
        container.addView(reloadButton)
        return container
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    private fun createSlotWebView(slotId: Int): WebView {
        val webView = WebView(this)

        // Profil harus ditetapkan segera setelah WebView dibuat & sebelum loadUrl/evalJS
        val activeCookieManager: CookieManager = if (
            slotId == 2 && WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)
        ) {
            val profile = ProfileStore.getInstance().getOrCreateProfile(slot2ProfileName)
            WebViewCompat.setProfile(webView, slot2ProfileName)
            profile.cookieManager.also { slot2CookieManager = it }
        } else {
            CookieManager.getInstance()
        }
        activeCookieManager.setAcceptCookie(true)
        activeCookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )

        webView.setOnTouchListener { _, event ->
            if (event.action == MotionEvent.ACTION_DOWN) {
                lastTouchedSlotId = slotId
            }
            false
        }

        // Akselerasi GPU & pra-raster di luar layar agar fast scroll tetap mulus walau jaringan lambat
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.overScrollMode = View.OVER_SCROLL_NEVER

        // Gunakan lebar viewport asli ponsel; tetap memakai desktop User-Agent agar WhatsApp Web tidak diblokir
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = false
            loadWithOverviewMode = false
            mediaPlaybackRequiresUserGesture = false
            offscreenPreRaster = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = desktopUserAgent
        }

        webView.isLongClickable = true
        webView.isHapticFeedbackEnabled = true

        webView.webViewClient = object : WebViewClient() {
            override fun onPageCommitVisible(view: WebView?, url: String?) {
                super.onPageCommitVisible(view, url)
                view?.evaluateJavascript(mobileViewScript, null)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                activeCookieManager.flush()
                view?.evaluateJavascript(mobileViewScript, null)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView?, title: String?) {
                super.onReceivedTitle(view, title)
                val count = unreadRegex.find(title ?: "")?.groupValues?.get(1)?.toIntOrNull() ?: 0
                val prev = lastUnread[slotId] ?: 0
                lastUnread[slotId] = count
                if (count > prev) {
                    showRealtimeNotification(slotId, count)
                }
            }
        }

        return webView
    }

    private fun setupSystemBarInsets() {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = true
        controller.isAppearanceLightNavigationBars = true

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { view, windowInsets ->
            val bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(
                bars.left,
                bars.top,
                bars.right,
                maxOf(bars.bottom, ime.bottom)
            )
            windowInsets
        }
    }

    private fun showRealtimeNotification(slotId: Int, count: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ActivityCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val slotName = if (slotId == 1) slot1Label else slot2Label
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            slotId,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle("$slotName · Pesan Baru")
            .setContentText("$count percakapan belum dibaca")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()

        NotificationManagerCompat.from(this).notify(100 + slotId, notification)
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            channelId,
            "${config.appName} Notifikasi Pesan",
            NotificationManager.IMPORTANCE_HIGH
        )
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(channel)
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ActivityCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                1001
            )
        }
    }
}
`;

  const readmeMd = `# ${config.appName} — Dual WhatsApp untuk Windows & Android

Paket ini memungkinkan Anda membuka **2 sesi WhatsApp sekaligus dengan 1 nomor yang sama** di Windows 10/11 dan Android menggunakan antarmuka ringan serta notifikasi real-time.

## Isi Paket

1. **\`portable/\` — Windows Ultra-Ringan (Tanpa Instal Node.js)**
   - \`Buka-DuaWA.bat\` — Klik 2 kali untuk membuka 2 jendela WhatsApp berdampingan.
   - \`Buka-DuaWA-Split.ps1\` — Skrip PowerShell dengan isolasi profil & auto-tiling layar.
   - \`Pasang-Shortcut-Desktop.bat\` — Membuat shortcut 1-klik di Desktop Windows.

2. **\`electron/\` — Windows Desktop Asli (\`.exe\`) dengan System Tray**
   - \`main.js\`, \`preload.js\`, \`index.html\`, \`renderer.js\`, \`config.json\`, \`package.json\`, \`assets/icon.png\`
   - \`build-exe.bat\` — Klik 2 kali untuk membangun \`${config.appName}.exe\` (membutuhkan Node.js LTS).

3. **\`android/\` — Proyek Android Native (Kotlin + Multi-Profile WebView)**
   - \`MainActivity.kt\`, \`AndroidManifest.xml\`, \`activity_main.xml\`, \`build.gradle.kts\`, \`settings.gradle.kts\`
   - Buka folder \`android/\` di **Android Studio** lalu pilih **Build > Build APK(s)** untuk menghasilkan APK siap pasang (mendukung mode split di tablet & tab cepat di HP).

## Cara Menautkan 1 Nomor ke 2 Sesi (Windows & Android)

WhatsApp resmi mendukung fitur **Perangkat Tertaut** (hingga 4 perangkat sekaligus tanpa perlu HP selalu online):

1. Jalankan \`Buka-DuaWA.bat\`, \`${config.appName}.exe\`, atau APK \`${config.appName}\` di Android.
2. Di HP utama Anda, buka **WhatsApp > Setelan (atau titik tiga) > Perangkat tertaut > Tautkan perangkat**.
3. Pindai kode QR pada **${config.slot1Label}**.
4. Ulangi langkah 2–3, lalu pindai kode QR pada **${config.slot2Label}**.

## Alternatif Cepat di Android Tanpa Build APK

- **Companion Mode + Dual Messenger**: Aktifkan fitur bawaan **Dual Messenger / Dual Apps / Klon Aplikasi** (Samsung, Xiaomi, Oppo, Vivo, Realme) untuk menggandakan WhatsApp, lalu pilih **Tautkan sebagai perangkat pendamping** pada aplikasi kedua.
- **2 Browser Berbeda**: Buka \`web.whatsapp.com\` (centang **Situs Desktop**) di Chrome dan satu lagi di Edge/Firefox/Brave.

## Konfigurasi Saat Ini

- Nama Aplikasi: ${config.appName}
- Slot 1: ${config.slot1Label}
- Slot 2: ${config.slot2Label}
- Tata Letak Awal: ${config.defaultLayout} (rasio ${config.splitRatio})
- Zoom: ${config.zoomPercent}%
- Hemat Memori: ${config.memorySaver ? 'Aktif' : 'Nonaktif'}
`;

  const allFiles: GeneratedFile[] = [];
  const includePortable =
    config.packageTarget === 'all' ||
    config.packageTarget === 'both' ||
    config.packageTarget === 'portable';
  const includeElectron =
    config.packageTarget === 'all' ||
    config.packageTarget === 'both' ||
    config.packageTarget === 'electron';
  const includeAndroid =
    config.packageTarget === 'all' || config.packageTarget === 'android';

  if (includePortable) {
    allFiles.push(
      {
        path: 'portable/Buka-DuaWA.bat',
        name: 'Buka-DuaWA.bat',
        group: 'portable',
        language: 'bat',
        description: 'Launcher 1-klik untuk membuka 2 jendela WhatsApp berdampingan tanpa instalasi Node.js.',
        content: launchBat,
      },
      {
        path: 'portable/Buka-DuaWA-Split.ps1',
        name: 'Buka-DuaWA-Split.ps1',
        group: 'portable',
        language: 'ps1',
        description: 'Skrip PowerShell dengan isolasi profil data dan auto-tiling Win32 API.',
        content: launchPs1,
      },
      {
        path: 'portable/Pasang-Shortcut-Desktop.bat',
        name: 'Pasang-Shortcut-Desktop.bat',
        group: 'portable',
        language: 'bat',
        description: 'Membuat shortcut aplikasi di Desktop Windows.',
        content: shortcutBat,
      }
    );
  }

  if (includeElectron) {
    allFiles.push(
      {
        path: 'electron/main.js',
        name: 'main.js',
        group: 'electron',
        language: 'js',
        description: 'Proses utama Electron dengan 2 partisi WebContentsView terpisah, Tray, dan notifikasi native Windows.',
        content: electronMainJs,
      },
      {
        path: 'electron/preload.js',
        name: 'preload.js',
        group: 'electron',
        language: 'js',
        description: 'Jembatan IPC aman (contextIsolation aktif) untuk toolbar aplikasi.',
        content: electronPreloadJs,
      },
      {
        path: 'electron/index.html',
        name: 'index.html',
        group: 'electron',
        language: 'html',
        description: 'Toolbar atas ringan tanpa framework berat (42px).',
        content: electronHtml,
      },
      {
        path: 'electron/renderer.js',
        name: 'renderer.js',
        group: 'electron',
        language: 'js',
        description: 'Pengendali tombol tata letak, suara, reload, DND, dan minimize ke tray.',
        content: electronRendererJs,
      },
      {
        path: 'electron/config.json',
        name: 'config.json',
        group: 'electron',
        language: 'json',
        description: 'Preferensi kustom dari panel Konfigurasi yang langsung terbaca oleh aplikasi.',
        content: electronConfigJson,
      },
      {
        path: 'electron/package.json',
        name: 'package.json',
        group: 'electron',
        language: 'json',
        description: 'Konfigurasi build installer NSIS & portable .exe dengan electron-builder.',
        content: electronPackageJson,
      },
      {
        path: 'electron/build-exe.bat',
        name: 'build-exe.bat',
        group: 'electron',
        language: 'bat',
        description: 'Skrip otomatis untuk memaketkan aplikasi menjadi file .exe di Windows.',
        content: buildExeBat,
      }
    );
  }

  const androidBuildApkBat = `@echo off
setlocal
title Build APK ${config.appName}
echo Memeriksa Gradle...
where gradle >nul 2>nul
if errorlevel 1 (
  echo Gradle belum terpasang di PATH.
  echo Cara paling mudah: buka folder "android" ini di Android Studio lalu klik Build ^> Build APK^(s^).
  echo Atau unggah folder "android" ke GitHub agar .github/workflows/build-apk.yml membuat APK otomatis.
  pause
  exit /b 1
)
call gradle assembleDebug
if errorlevel 1 (
  echo Gagal membangun APK. Pastikan JDK 17 dan Android SDK 35 sudah terpasang.
  pause
  exit /b 1
)
echo.
echo Selesai! File APK tersedia di: app\\build\\outputs\\apk\\debug\\app-debug.apk
pause
endlocal
`;

  const androidGithubAction = `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Setup JDK 17
        uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v4
        with:
          packages: 'platform-tools build-tools;35.0.0 platforms;android-35'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v6
        with:
          gradle-version: '8.14.9'
          cache-provider: basic

      - name: Cache Debug Keystore
        uses: actions/cache@v5
        with:
          path: .duawa-signing/debug.keystore
          key: duawa-debug-keystore-v2

      - name: Prepare Persistent Debug Keystore
        id: keystore
        env:
          KEYSTORE_B64: \${{ secrets.ANDROID_DEBUG_KEYSTORE_BASE64 }}
        run: |
          KEYSTORE_DIR="$GITHUB_WORKSPACE/.duawa-signing"
          KEYSTORE_FILE="$KEYSTORE_DIR/debug.keystore"
          mkdir -p "$KEYSTORE_DIR"
          if [ -n "$KEYSTORE_B64" ]; then
            printf '%s' "$KEYSTORE_B64" | base64 -d > "$KEYSTORE_FILE"
            echo "source=SECRET" >> "$GITHUB_OUTPUT"
            echo "Menggunakan debug keystore permanen dari GitHub Secret ANDROID_DEBUG_KEYSTORE_BASE64."
          elif [ -f "$KEYSTORE_FILE" ]; then
            echo "source=CACHE" >> "$GITHUB_OUTPUT"
            echo "Menggunakan ulang debug keystore dari cache."
          else
            keytool -genkeypair -v \\
              -keystore "$KEYSTORE_FILE" \\
              -storepass android \\
              -alias androiddebugkey \\
              -keypass android \\
              -keyalg RSA \\
              -keysize 2048 \\
              -validity 10000 \\
              -dname "CN=Android Debug,O=Android,C=US"
            echo "source=BARU" >> "$GITHUB_OUTPUT"
            echo "Debug keystore baru dibuat di $KEYSTORE_FILE dan akan disimpan ke cache."
          fi
          SHA256=$(keytool -list -v -keystore "$KEYSTORE_FILE" -storepass android -alias androiddebugkey 2>/dev/null | grep -m1 'SHA256:' | sed 's/.*SHA256:[[:space:]]*//')
          echo "Keystore SHA-256: $SHA256"
          echo "sha256=$SHA256" >> "$GITHUB_OUTPUT"

      - name: Build Debug APK
        env:
          DUAWA_KEYSTORE_PATH: \${{ github.workspace }}/.duawa-signing/debug.keystore
          DUAWA_KEYSTORE_PASS: android
          DUAWA_KEY_ALIAS: androiddebugkey
          DUAWA_KEY_PASS: android
        run: gradle assembleDebug --no-daemon --stacktrace

      - name: Verify APK Signature
        id: verify
        run: |
          APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
          APKSIGNER="$ANDROID_HOME/build-tools/35.0.0/apksigner"
          if [ -x "$APKSIGNER" ]; then
            OUT=$("$APKSIGNER" verify --print-certs "$APK_PATH")
            echo "$OUT"
            CERT_SHA=$(echo "$OUT" | grep -m1 'SHA-256 digest:' | sed 's/.*SHA-256 digest:[[:space:]]*//')
            echo "cert_sha256=$CERT_SHA" >> "$GITHUB_OUTPUT"
          else
            echo "cert_sha256=tidak-tersedia" >> "$GITHUB_OUTPUT"
          fi

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v6
        with:
          name: ${safeName}-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error

      - name: Publish APK to GitHub Releases
        env:
          GH_TOKEN: \${{ github.token }}
          KS_SOURCE: \${{ steps.keystore.outputs.source }}
          CERT_SHA: \${{ steps.verify.outputs.cert_sha256 }}
        run: |
          cp app/build/outputs/apk/debug/app-debug.apk ${safeName}-debug.apk
          NOTES="Unduh file ${safeName}-debug.apk di bawah. Sumber Keystore: \${KS_SOURCE} | SHA-256 APK: \${CERT_SHA}"
          if gh release view latest >/dev/null 2>&1; then
            gh release upload latest ${safeName}-debug.apk --clobber
            gh release edit latest \\
              --title "${config.appName} Android APK (Latest)" \\
              --notes "$NOTES"
          else
            gh release create latest ${safeName}-debug.apk \\
              --title "${config.appName} Android APK (Latest)" \\
              --notes "$NOTES"
          fi
`;

  const androidGuideMd = `# Panduan Build APK — ${config.appName}

Folder \`android/\` ini sudah lengkap dan siap dibangun menjadi file **\`.apk\`** Android (min. Android 8.0 / API 26, target Android 15 / API 35).

## Cara 1 — Android Studio (Lokal, Paling Umum)

1. Buka **Android Studio** > pilih **Open** > arahkan ke folder \`android/\`.
2. Tunggu Gradle Sync selesai (pastikan terhubung internet saat pertama kali).
3. Klik menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. Setelah selesai, klik **locate** atau ambil file di:
   \`app/build/outputs/apk/debug/app-debug.apk\`.
5. Kirim file APK ke HP Android lalu pasang (izinkan **Instal aplikasi tidak dikenal** jika diminta).

## Cara 2 — GitHub Actions (Tanpa Instal Android Studio)

1. Buat repository baru di GitHub.
2. Unggah **seluruh isi folder \`android/\`** (termasuk folder tersembunyi \`.github/workflows/build-apk.yml\`).
3. Buka tab **Actions** > pilih **Build Android APK** > klik **Run workflow**.
4. Setelah centang hijau (± 2–3 menit), unduh file **\`${safeName}-debug-apk\`** di bagian **Artifacts**.

## Fitur yang Sudah Siap di APK

- **2 profil WebView terpisah** (\`wa_slot_1\` & \`wa_slot_2\`) memakai \`androidx.webkit:webkit:1.12.1\`.
- **Chat berbeda bersamaan**: tab di HP, layar terpisah (split) otomatis di tablet (≥ 720dp).
- **Reply, Copy & Reaksi**: tekan lama teks bawaan WhatsApp Web tetap aktif, ditambah bar salin cepat emot dengan **\`✅\`** dan **\`❌\`** di paling depan.
- **Notifikasi Android 13+**: channel notifikasi prioritas tinggi otomatis dibuat saat dibuka.
`;

  if (includeAndroid) {
    const pkgDir = safeName.toLowerCase();
    allFiles.push(
      {
        path: `android/app/src/main/java/id/duawa/${pkgDir}/MainActivity.kt`,
        name: 'MainActivity.kt',
        group: 'android',
        language: 'kt',
        description: 'Activity Kotlin sesi bersama (login sekali di Slot 1 otomatis masuk Slot 2), mode Full Screen, dan bar emot cepat.',
        content: androidMainActivityKt,
      },
      {
        path: 'android/app/src/main/AndroidManifest.xml',
        name: 'AndroidManifest.xml',
        group: 'android',
        language: 'xml',
        description: 'Manifest Android dengan ikon launcher, izin internet, notifikasi, dan mode singleTask.',
        content: androidManifest,
      },
      {
        path: 'android/app/src/main/res/layout/activity_main.xml',
        name: 'activity_main.xml',
        group: 'android',
        language: 'xml',
        description: 'Tata letak ringan dengan tab Slot 1/Slot 2, Split, dan bar emot cepat.',
        content: androidLayoutXml,
      },
      {
        path: 'android/app/src/main/res/values/strings.xml',
        name: 'strings.xml',
        group: 'android',
        language: 'xml',
        description: 'Resource nama aplikasi Android.',
        content: androidStringsXml,
      },
      {
        path: 'android/app/src/main/res/drawable/ic_launcher.xml',
        name: 'ic_launcher.xml',
        group: 'android',
        language: 'xml',
        description: 'Ikon vektor aplikasi DuaWA untuk layar utama Android.',
        content: androidLauncherIconXml,
      },
      {
        path: 'android/app/src/main/res/drawable/ic_reload.xml',
        name: 'ic_reload.xml',
        group: 'android',
        language: 'xml',
        description: 'Ikon vektor mulai ulang untuk tombol refresh di tiap layar.',
        content: androidReloadIconXml,
      },
      {
        path: 'android/app/src/main/res/drawable/bg_reload_button.xml',
        name: 'bg_reload_button.xml',
        group: 'android',
        language: 'xml',
        description: 'Latar tombol bulat semi-transparan untuk tombol mulai ulang.',
        content: androidReloadBgXml,
      },
      {
        path: 'android/app/src/main/assets/mobile_view.js',
        name: 'mobile_view.js',
        group: 'android',
        language: 'js',
        description: 'Skrip CSS/JS tampilan WhatsApp mobile satu kolom untuk layar split Android.',
        content: androidMobileViewJs,
      },
      {
        path: 'android/app/build.gradle.kts',
        name: 'build.gradle.kts (app)',
        group: 'android',
        language: 'kts',
        description: 'Konfigurasi build modul app (JDK 17, compileSdk 35, androidx.webkit 1.12.1).',
        content: androidBuildGradle,
      },
      {
        path: 'android/build.gradle.kts',
        name: 'build.gradle.kts (root)',
        group: 'android',
        language: 'kts',
        description: 'Deklarasi plugin Android Gradle dan Kotlin untuk proyek root.',
        content: androidRootBuildGradle,
      },
      {
        path: 'android/settings.gradle.kts',
        name: 'settings.gradle.kts',
        group: 'android',
        language: 'kts',
        description: 'Konfigurasi proyek Gradle Android Studio.',
        content: androidSettingsGradle,
      },
      {
        path: 'android/gradle.properties',
        name: 'gradle.properties',
        group: 'android',
        language: 'properties',
        description: 'Properti memori dan AndroidX agar Gradle build berjalan lancar.',
        content: androidGradleProperties,
      },
      {
        path: 'android/build-apk.bat',
        name: 'build-apk.bat',
        group: 'android',
        language: 'bat',
        description: 'Skrip build APK 1-klik di Windows (memerlukan JDK 17 + Android SDK + Gradle).',
        content: androidBuildApkBat,
      },
      {
        path: 'android/.github/workflows/build-apk.yml',
        name: 'build-apk.yml',
        group: 'android',
        language: 'yml',
        description: 'GitHub Actions untuk membangun file app-debug.apk otomatis di cloud tanpa Android Studio.',
        content: androidGithubAction,
      },
      {
        path: 'android/PANDUAN-BUILD-APK.md',
        name: 'PANDUAN-BUILD-APK.md',
        group: 'android',
        language: 'md',
        description: 'Panduan langkah demi langkah membuat APK via Android Studio atau GitHub Actions.',
        content: androidGuideMd,
      }
    );
  }

  allFiles.push({
    path: 'README.md',
    name: 'README.md',
    group: 'docs',
    language: 'md',
    description: 'Panduan lengkap Windows & Android dalam Bahasa Indonesia.',
    content: readmeMd,
  });

  return allFiles;
}

function generateIconPngBlob(): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    // Rounded square background
    const r = 56;
    ctx.fillStyle = '#0F7A53';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(256 - r, 0);
    ctx.quadraticCurveTo(256, 0, 256, r);
    ctx.lineTo(256, 256 - r);
    ctx.quadraticCurveTo(256, 256, 256 - r, 256);
    ctx.lineTo(r, 256);
    ctx.quadraticCurveTo(0, 256, 0, 256 - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    // Dual stacked speech panes representing 2 synced WhatsApp sessions
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.strokeRect(56, 56, 98, 98);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(102, 102, 98, 98);

    ctx.fillStyle = '#0F7A53';
    ctx.font = '700 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2', 151, 154);

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadSingleFile(file: GeneratedFile): Promise<void> {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadWindowsZip(config: AppConfig): Promise<string> {
  const zip = new JSZip();
  const safeName = sanitizeFolderName(config.appName);
  const files = generateFiles(config);

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  if (
    config.packageTarget === 'all' ||
    config.packageTarget === 'both' ||
    config.packageTarget === 'electron'
  ) {
    const iconBlob = await generateIconPngBlob();
    if (iconBlob) {
      zip.file('electron/assets/icon.png', iconBlob);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const suffix =
    config.packageTarget === 'all'
      ? 'Windows-Android'
      : config.packageTarget === 'android'
      ? 'Android'
      : 'Windows';
  const filename = `${safeName}-${suffix}.zip`;
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export async function downloadAndroidApkZip(config: AppConfig): Promise<string> {
  const zip = new JSZip();
  const safeName = sanitizeFolderName(config.appName);
  const files = generateFiles({ ...config, packageTarget: 'android' });

  for (const file of files) {
    const relativePath = file.path.startsWith('android/')
      ? file.path.slice('android/'.length)
      : file.path;
    zip.file(relativePath, file.content);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = `${safeName}-Android-APK-Project.zip`;
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export async function downloadWindowsPcZip(config: AppConfig): Promise<string> {
  const zip = new JSZip();
  const safeName = sanitizeFolderName(config.appName);
  const files = generateFiles({ ...config, packageTarget: 'both' });

  for (const file of files) {
    if (file.path.startsWith('electron/')) {
      zip.file(`desktop/${file.path.slice('electron/'.length)}`, file.content);
    } else {
      zip.file(file.path, file.content);
    }
  }

  const iconBlob = await generateIconPngBlob();
  if (iconBlob) {
    zip.file('desktop/assets/icon.png', iconBlob);
  }

  zip.file(
    '.github/workflows/build-windows.yml',
    `name: Build Windows PC (.exe)

on:
  push:
    branches: [ main, master ]
    paths:
      - 'desktop/**'
      - '.github/workflows/build-windows.yml'
  workflow_dispatch:

jobs:
  build-windows:
    runs-on: windows-latest
    permissions:
      contents: write
    defaults:
      run:
        working-directory: desktop
    steps:
      - name: Checkout repository
        uses: actions/checkout@v5
      - name: Setup Node.js 22
        uses: actions/setup-node@v6
        with:
          node-version: '22'
      - name: Install desktop dependencies
        run: npm install --no-audit --no-fund
      - name: Build Windows Installer & Portable (.exe)
        env:
          CSC_IDENTITY_AUTO_DISCOVERY: 'false'
        run: npm run dist
      - name: Upload Windows PC Artifacts
        uses: actions/upload-artifact@v6
        with:
          name: ${safeName}-Windows-PC
          path: |
            desktop/dist/${safeName}-Setup.exe
            desktop/dist/${safeName}-Portable.exe
          if-no-files-found: error
`
  );

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = `${safeName}-Windows-PC-Project.zip`;
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}
