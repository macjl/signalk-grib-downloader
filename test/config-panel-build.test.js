const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const test = require('node:test')

test('the configuration panel bundle uses the host React API without development JSX', async () => {
  const bundle = await fs.readFile(path.join(__dirname, '../public/grib-downloader-config.js'), 'utf8')
  assert.equal(/\bjsxDEV\b/.test(bundle), false, 'production builds must not contain jsxDEV')
  assert.equal(/\.createElement\b/.test(bundle), true, 'JSX must use the shared React module')
})
