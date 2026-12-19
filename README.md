# Drip 💧

A tiny desktop companion that reminds you to drink water. It stays out of the way: every 45 minutes a chibi
character walks in along the Windows taskbar, holds up a water bottle and asks you to drink, then walks back out.
The bottle fills up through the day toward your goal (3 L by default, resets at midnight).

Built with Electron + TypeScript (electron-vite). Everything is stored locally — no backend, no login.

## How it behaves

- Hidden most of the time; lives in the system tray (water-drop icon).
- Every 45 min (09:00–23:00): walks in from the right edge, thirsty face, speech bubble with **Done ✓** (logs 250 ml) or **Later** (10 min snooze). Ignored → gentle nudge every 10 min, at most 3, then it gives up until the next interval.
- Fullscreen app, game or presentation in front → no walking over it, just a quiet Windows toast.
- Tray left-click: shows the character with today's progress and **+1 glass**. Tray right-click / right-click on the character: drink, remind now, pause 1 hour, hide for today, quit.
- **Settings** (tray → Settings…): daily goal in litres, glass size, reminder interval (15–120 min), active hours, sound, walking, start with Windows, plus today's progress and a 7-day chart. Changes save instantly. Quick picks for **Remind every** and **Daily goal** are also right in the tray menu.
- The character never stays on the desktop: with no reminder waiting it walks off after a few idle seconds.
- Click the character: progress bubble. Double-click: a twirl. Drag it anywhere; drop it near the taskbar and it snaps back on.

## Status

| Step | What | State |
| --- | --- | --- |
| 1 | Plan and folder structure | ✅ |
| 2 | Transparent always-on-top window, idle animation, click-through, dragging | ✅ |
| 3 | Scheduler, thirsty state, speech bubble, toast | ✅ |
| 4 | Tracking, progress bubble, happy / sleepy / walk | ✅ |
| 5 | Settings window, tray, start with Windows | ✅ |
| 5b | Windows installer (.exe) | ⏳ |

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

To see a reminder right away instead of waiting 45 minutes, use the tray menu's **Remind me now**, or start with:

```powershell
$env:DRIP_FIRST_REMINDER_SEC = 5; npm run dev
```

`$env:DRIP_USER_DATA = "C:\some\test\folder"` runs a dev copy with separate data (it won't touch your real history). `$env:DRIP_OPEN_SETTINGS = 1` opens the settings window at launch.

> If `npm run dev` says **"Electron uninstall"**, the Electron binary did not download during install. Run `node node_modules/electron/install.js` once.

## Build the installer

_Coming in step 5_ (`npm run dist` → `release/Drip-Setup-x.y.z.exe`).

## Folder structure

```
src/
├─ shared/            types, defaults and IPC channel names used by every process
├─ main/              Electron main process
│  ├─ index.ts           app lifecycle, single-instance lock
│  ├─ controller.ts      wires scheduler → character / toast, handles clicks
│  ├─ scheduler.ts       the one reminder timer (sleep/wake, snooze, pause, hours, midnight)
│  ├─ tracking.ts        ml per day, 7-day history
│  ├─ storage.ts         electron-store (settings, position, history)
│  ├─ characterWindow.ts transparent window, click-through, drag, walk in/out
│  ├─ positioning.ts     taskbar / multi-monitor / DPI math
│  ├─ fullscreen.ts      "is a fullscreen app in front?" (Windows API via koffi)
│  ├─ notifications.ts   Windows toast
│  ├─ tray.ts, trayIcon.ts, menu.ts
│  └─ devOverrides.ts    test-only env overrides
├─ preload/           contextBridge APIs (contextIsolation on, no nodeIntegration)
└─ renderer/
   ├─ character/      the character SVG, moods, speech bubble, chime, hit-testing
   └─ settings/       settings window (dark #0B0B0B, gold #D4AF37, Inter)
```

Data is stored in `%APPDATA%\Drip\drip.json`.

## How the tricky parts work

- **Click-through:** the window ignores the mouse (`setIgnoreMouseEvents(true, { forward: true })`) but still receives mouse-move events. The page hit-tests the cursor against Drip's SVG shape and only asks the main process to catch clicks while the cursor is over Drip.
- **Taskbar position:** a display's `workArea` excludes the taskbar, so the bottom of the work area is the top of the taskbar. Drip's window bottom is placed there.
- **Sleep/wake:** the scheduler stores the absolute time the next reminder is due and checks it every 15 s, instead of one long `setTimeout`. After the PC sleeps, the next check sees the real clock, so nothing fires in a burst; on resume there's a 1-minute grace period. Midnight reset needs no timer: history is keyed by local date.
- **Fullscreen:** `SHQueryUserNotificationState` is the same check Windows uses before showing its own notifications.
- **Dragging:** the renderer reports drag start/end; the main process moves the window to follow `screen.getCursorScreenPoint()` (DIPs, correct across monitors and scaling). The position is saved relative to the display it was dropped on and snaps back onto the taskbar when dropped near it.
