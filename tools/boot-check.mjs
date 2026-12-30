import assert from 'node:assert/strict'
import fs from 'node:fs'
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('src/main.jsx','utf8')
assert.match(html,/animation:apex-boot-out 2s linear both/)
assert.match(html,/setTimeout\(function\(\)\{document\.getElementById\('apex-boot'\)\?\.remove\(\)\},2000\)/)
assert.ok(html.indexOf('id="apex-boot"')<html.indexOf('src="/src/main.jsx"'))
assert.ok(source.includes('Math.max(0,1800-elapsed)'))
assert.ok(!source.includes('<Loader brand'))
console.log('PASS — first-paint branded loader uses an independent 2-second timeline')
