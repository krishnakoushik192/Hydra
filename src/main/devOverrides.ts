import { app } from 'electron'

/*
 * Imported FIRST by index.ts, before anything creates electron-store.
 * HYDRA_USER_DATA=<folder> runs Hydra with a separate data folder (and a
 * separate single-instance lock), so tests never touch your real history.
 */
const dir = process.env['HYDRA_USER_DATA']
if (dir && !app.isPackaged) app.setPath('userData', dir)
