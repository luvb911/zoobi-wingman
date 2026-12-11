// GitHub Pages serves 404.html for unknown paths. Copying the SPA shell there
// makes deep links and OAuth redirects work without a server.
import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const index = join(dist, 'index.html')
if (!existsSync(index)) {
  console.error('dist/index.html missing — run vite build first')
  process.exit(1)
}
copyFileSync(index, join(dist, '404.html'))
writeFileSync(join(dist, '.nojekyll'), '')
console.log('copied index.html -> 404.html')
