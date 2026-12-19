import { app } from 'electron'

/*
 * Imported FIRST by index.ts, before anything creates electron-store.
 * DRIP_USER_DATA=<folder> runs Drip with a separate data folder (and a
 * separate single-instance lock), so tests never touch your real history.
 */
const dir = process.env['DRIP_USER_DATA']
if (dir && !app.isPackaged) app.setPath('userData', dir)
