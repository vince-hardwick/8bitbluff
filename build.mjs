import {build} from 'esbuild'
import fs from 'node:fs'
import {PNG} from 'pngjs'
import {header} from './tools/branding.mjs'

const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r','').trimEnd()
const notices=['z80-base','z80-emulator'].map(pkg=>{
 const dir='node_modules/'+pkg+'/'
 return pkg+' '+JSON.parse(read(dir+'package.json')).version+'\n'+read(dir+'LICENSE')
}).join('\n\n')
await build({entryPoints:['src/browser.js'],bundle:true,format:'esm',minify:true,
 banner:{js:'/*!\n'+notices+'\n*/'},outfile:'dist/emulator.js'})
const library=`SDCC 4.5.0 Z80 library source
------------------------------
The nine linked modules and their required headers follow the GNU GPL
version 2 text. See each source file for its authors, licence terms and
special linking exception. The sources use LF line endings.

Save each section under its indicated relative path, omitting the ===
lines. From that directory, with SDCC 4.5.0 on PATH, build the objects with

  sdcc -mz80 --nostdinc -Iinclude -c lib/src/_divulong.c -o _divulong.rel
  for s in lib/src/z80/*.s; do
    sdasz80 -plosgff -o "$(basename "$s" .s).rel" "$s"
  done
  sdar -rc z80.lib *.rel

The game uses the standard SDCC Z80 library. See build.sh in the project
for compiler and linker options. The "Libraries Linked" section of
build/game.map identifies the objects used in this release.`
// The public host serves text/plain without a charset. Signal UTF-8 in the file.
fs.writeFileSync('dist/licenses.txt','\uFEFF'+
 ['credits.txt','LICENSE'].map(read).concat(notices,library,read('tools/sdcc-4.5.0.txt')).join('\n\n')+'\n')

// Enlarge the approved left chip by four, keeping the edges pixel sharp.
const icon=new PNG({width:32,height:32})
for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const p=4*(32*y+x),col=4+(x>>2)
 if(header[col>>3][1][y>>2]&(128>>(col&7)))icon.data.set([205,205,0,255],p)
}
fs.writeFileSync('dist/chip.png',PNG.sync.write(icon))
