const { spawnSync } = require('node:child_process')
const { mkdtempSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const userData = mkdtempSync(join(tmpdir(), 'vocab-smoke-'))
for (const phase of ['exercise', 'reload']) {
  const env = { ...process.env, VOCAB_TEST_DATA: userData, VOCAB_TEST_PHASE: phase }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.ELECTRON_RENDERER_URL
  const result = spawnSync(require('electron'), ['scripts/desktop-smoke.cjs'], { env, stdio: 'inherit', timeout: 60000, windowsHide: true })
  if (result.error || result.status !== 0) { console.error(result.error || `Desktop test failed: ${phase}`); process.exit(1) }
}
console.log(`Desktop smoke passed (isolated data: ${userData})`)
