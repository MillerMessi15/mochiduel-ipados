import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = new URL('../dist/', import.meta.url)
const entries = await readdir(dist, { recursive: true, withFileTypes: true })
const files = entries
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map(relativeToDist)
  .sort()

function relativeToDist(entry) {
  const root = fileURLToPath(dist)
  return relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')
}

const workerUrl = new URL('sw.js', dist)
const worker = await readFile(workerUrl, 'utf8')
const fingerprint = createHash('sha256').update(worker)
for (const file of files) {
  fingerprint.update(file).update('\0').update(await readFile(new URL(file, dist)))
}
await writeFile(workerUrl, worker
  .replace('__MOCHI_VERSION__', fingerprint.digest('hex').slice(0, 16))
  .replace('/* __MOCHI_FILES__ */ []', JSON.stringify(files)))
console.log(`[PWA] Precached ${files.length} production files.`)
