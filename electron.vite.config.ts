import { resolve } from 'path'
import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {
    build: {
      // electron-store is ESM-only while our main bundle is CommonJS, so it is
      // bundled in instead of being require()'d from node_modules at runtime.
      externalizeDeps: { exclude: ['electron-store'] },
      rolldownOptions: {
        input: { index: resolve(__dirname, 'src/main/index.ts') }
      }
    }
  },
  preload: {
    build: {
      // Sandboxed preloads can only require('electron'), not sibling chunk
      // files, so each preload is bundled as one self-contained file.
      isolatedEntries: true,
      rolldownOptions: {
        input: {
          character: resolve(__dirname, 'src/preload/character.ts'),
          settings: resolve(__dirname, 'src/preload/settings.ts')
        }
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    build: {
      rolldownOptions: {
        input: {
          character: resolve(__dirname, 'src/renderer/character/index.html'),
          settings: resolve(__dirname, 'src/renderer/settings/index.html')
        }
      }
    }
  }
})
