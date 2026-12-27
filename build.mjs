import {build} from 'esbuild'
import fs from 'node:fs'
await build({entryPoints:['src/browser.js'],bundle:true,format:'esm',minify:true,outfile:'dist/emulator.js'})
fs.writeFileSync('dist/licenses.txt',['z80-base','z80-emulator'].map(pkg=>pkg+'\n'+fs.readFileSync('node_modules/'+pkg+'/LICENSE','utf8')).join('\n'))
