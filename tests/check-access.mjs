import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const routes=JSON.parse(readFileSync('.next/server/app-paths-manifest.json','utf8'))
assert.ok(routes['/page'])
assert.ok(!Object.keys(routes).some(route=>route.startsWith('/api/')))
