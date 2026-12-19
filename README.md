# Drip 💧

A tiny water-drop companion that lives on top of your Windows taskbar and reminds you to drink water.

Built with Electron + TypeScript (electron-vite). Everything is stored locally — no backend, no login.

## Status

| Step | What | State |
| --- | --- | --- |
| 1 | Plan and folder structure | ✅ |
| 2 | Transparent always-on-top window, idle animation, click-through, dragging | ✅ |
| 3 | Scheduler, thirsty state, speech bubble, toast | ⏳ |
| 4 | Tracking, progress bubble, happy / sleepy / walk | ⏳ |
| 5 | Settings window, tray, start with Windows, installer | ⏳ |

## Requirements

- Windows 10/11
- Node.js 20+ (developed on Node 24)

## Run in development

```powershell
npm install
npm run dev
```

`npm run dev` starts Vite with hot reload for the renderer and restarts Electron when main/preload code changes.

To run the production build without packaging:

```powershell
npm run build
npm start
```

> If `npm run dev` says **"Electron uninstall"**, the Electron binary did not download during install. Run `node node_modules/electron/install.js` once.

## Build the installer

_Coming in step 5_ (`npm run dist` → `release/Drip-Setup-x.y.z.exe`).

## Folder structure

```
src/
├─ shared/            types, defaults and IPC channel names used by every process
├─ main/              Electron main process
│  ├─ index.ts           app lifecycle, single-instance lock
│  ├─ storage.ts         electron-store (settings, position, history)
│  ├─ characterWindow.ts transparent window, click-through, drag
│  └─ positioning.ts     taskbar / multi-monitor / DPI math
├─ preload/           contextBridge APIs (contextIsolation on, no nodeIntegration)
└─ renderer/
   └─ character/      Drip's SVG, animations, hit-testing
```

Data is stored in `%APPDATA%\drip\drip.json`.

## How the tricky parts work

- **Click-through:** the window ignores the mouse (`setIgnoreMouseEvents(true, { forward: true })`) but still receives mouse-move events. The page hit-tests the cursor against Drip's SVG shape and only asks the main process to catch clicks while the cursor is over Drip.
- **Taskbar position:** a display's `workArea` excludes the taskbar, so the bottom of the work area is the top of the taskbar. Drip's window bottom is placed there.
- **Dragging:** the renderer reports drag start/end; the main process moves the window to follow `screen.getCursorScreenPoint()` (DIPs, correct across monitors and scaling). The position is saved relative to the display it was dropped on and snaps back onto the taskbar when dropped near it.
