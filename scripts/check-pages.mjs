import { appendFileSync, copyFileSync, readFileSync, readdirSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

// Supplement Vite's bundled package licenses with notices and generated CSS attribution.
const read = path => readFileSync(path, 'utf8')
const notices = 'dist/notices.txt'
for (const path of ['dexie/NOTICE', 'tailwindcss/LICENSE']) {
  appendFileSync(notices, '\n\n## '+path+'\n\n'+read('node_modules/'+path))
}
copyFileSync('LICENSE','dist/LICENSE.txt')

const files = readdirSync('dist',{recursive:true})
for (const file of files) {
  const stat = lstatSync(join('dist', file))
  const name = file.replaceAll('\\','/')
  if (stat.isDirectory()) {
    assert(['assets','brand'].includes(name), 'Unexpected output directory: '+name)
    continue
  }
  assert(stat.isFile() && stat.nlink===1, 'Unexpected link: '+name)
  assert(/^(index\.html|LICENSE\.txt|notices\.txt|assets\/[\w-]+\.(js|css)|brand\/[\w-]+\.(png|svg))$/.test(name), 'Unexpected output: '+name)
}
const html = read('dist/index.html')
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
assert(refs.some(([,url])=>url.endsWith('.js')))
for (const [,url] of refs) {
  assert(url.startsWith('/horizon-within/'), 'Wrong base: '+url)
  assert(lstatSync(join('dist',url.slice('/horizon-within/'.length))).isFile())
}
console.log('Pages artifact checked locally.')
