import { build } from 'esbuild'
import fs from 'node:fs'
import { serve } from './server.mjs'
const read = (path) => fs.readFileSync(path, 'utf8')
const out = 'dist'
fs.mkdirSync(out, { recursive: true })
async function bundle() {
  const result = await build({
    entryPoints: ['main.js'],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: 'es2021',
  })
  const html = read('shell.html')
    .replace('data-version="build"', () => 'data-version="' + JSON.parse(read('package.json')).version + '"')
    .replace('/*css*/', () => read('style.css'))
    .replace(/asset\((.*?)\)/g, (_, path) => fs.readFileSync(path).toString('base64'))
    .replace('/*js*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  fs.writeFileSync(out + '/Dead Circuit.html', html)
  fs.writeFileSync(
    out + '/LICENSES.txt',
    ['three', '@fontsource/anton', '@fontsource/ibm-plex-mono', '@fontsource/barlow-condensed']
      .map((n) => n + '\n' + read('node_modules/' + n + '/LICENSE'))
      .join('\n\n'),
  )
  console.log('Built standalone game, ' + (html.length / 1e6).toFixed(2) + ' MB')
  return html
}
await bundle()
if (process.argv.includes('--pages')) {
  fs.copyFileSync(out + '/Dead Circuit.html', 'index.html')
  fs.copyFileSync(out + '/LICENSES.txt', 'LICENSES.txt')
}
for (const file of ['server.mjs', 'Play and Log.cmd', 'report.mjs', 'BALANCE.md', 'PATCH.md'])
  fs.copyFileSync(file, out + '/' + file)
if (process.argv.includes('--serve')) serve(bundle)
