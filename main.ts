import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildDossier } from './vendor/makefun-game.ts'

const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output')
mkdirSync(destination, { recursive: true })
for (const section of ['game', 'screenshots']) {
  const source = join(import.meta.dirname, section)
  cpSync(source, join(destination, section), { recursive: true, force: false, errorOnExist: true })
}
const dossier = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
})
writeFileSync(join(destination, 'dossier.json'), dossier)
