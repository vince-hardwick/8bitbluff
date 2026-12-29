// Check the actual distribution and independent damaged copies in memory.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r','')
const files=new Map(fs.readdirSync('dist').map(name=>[name,read('dist/'+name)]))
const modules=[...read('build/game.map').split('Libraries Linked')[1].matchAll(/\[ (\w+)\.rel \]/g)].map(m=>m[1])
assert.equal(modules.length,9)
const verify=copy=>{
 const html=copy.get('index.html'),js=copy.get('emulator.js'),companion=copy.get('licenses.txt')
 assert(companion.startsWith('\uFEFF'),'UTF-8 marker for plain-text hosting')
 const credits=companion.slice(1)
 assert(html.includes('Free single-player Texas Hold’em for the ZX Spectrum 128K. Virtual chips only. No deposits, purchases, cash prizes or prizes of real-world value. Intended for adults aged 18 and over.'))
 assert(html.includes('8-Bit Bluff')&&html.includes('Credits &amp; Licences'))
 for(const [,file] of html.matchAll(/(?:href|src)="\.\/([^"?]+)/g))assert(copy.has(file),'missing '+file)
 assert(html.includes('chip.png')&&html.includes('licenses.txt'))
 assert.deepEqual([...copy.keys()].sort(),['8BitBluff.tap','chip.png','emulator.js','index.html','licenses.txt','screen.css'],'unexpected file in release')
 assert(!/heads up hold|\.rom\b|jsspeccy/i.test(html+js))
 const version=html.match(/emulator\.js\?v=(\d+)"/)?.[1]
 const download=html.match(/<a\b([^>]*)>Get the \.tap file for your emulator<\/a>/)?.[1]
 assert(download?.includes('download="8BitBluff-v'+version+'.tap"'),'missing or mislabelled emulator download')
 assert(download.includes('href="./8BitBluff.tap?v='+version+'"'),'download must match the playable game tape')
 assert(html.includes('href="https://github.com/vince-hardwick/8bitbluff"'),'missing public GitHub repository link')
 const footer=html.match(/<footer>([\s\S]*?)<\/footer>/)?.[1]||''
 const notice=footer.match(/<details>\s*<summary>Privacy<\/summary>([\s\S]*?)<\/details>/)?.[1]
 assert(notice,'missing collapsed Privacy disclosure')
 for(const topic of ['saves your player name','progress in this browser','never uploads your record',
  'clear site data','OpenAI','Cloudflare','security checks','visitors','page views']){
  assert(notice.toLowerCase().includes(topic.toLowerCase()),'privacy notice missing '+topic)
 }
 for(const asset of ['screen.css','licenses.txt'])assert(version&&html.includes(asset+'?v='+version+'"'),'asset version')
 assert.equal(credits.match(/^8-Bit Bluff .* v(\d+)$/m)?.[1],version,'credits version')
 assert.deepEqual([...js.matchAll(/fetch\(([^)]+)\)/g)].map(m=>m[1]),['"./8BitBluff.tap?v='+version+'"'])
 for(const pkg of ['z80-base','z80-emulator']){
  const path='node_modules/'+pkg+'/'
  const notice=pkg+' '+JSON.parse(read(path+'package.json')).version+'\n'+read(path+'LICENSE').trim()
  assert(js.includes(notice)&&credits.includes(notice),'missing MIT notice for '+pkg)
 }
 assert(credits.includes(read('LICENSE').trim()))
 for(const file of ['COPYING.txt','include/stdbool.h','include/sdcc-lib.h','include/asm/z80/features.h',
  ...modules.map(m=>m==='_divulong'?'lib/src/_divulong.c':'lib/src/z80/'+m+'.s')]){
  assert(credits.includes('=== '+file+' ===\n'),'missing SDCC file '+file)
 }
 const sources=credits.slice(credits.indexOf('=== COPYING.txt ==='))
 assert.equal(createHash('sha256').update(sources).digest('hex'),'b3502cf3bd3af2b11282301042eeb8c0ef7729a16c33833cfc9a39c146ff5e81','SDCC source or licence changed')
}
verify(files)
for(const [name,from,to,reason] of [
 ['index.html',/The game saves[^.]*\. It never uploads your record\./,'',/privacy notice missing/],
 ['emulator.js','z80-base 2.0.1','',/missing MIT notice/],
 ['licenses.txt','z80-emulator 2.3.0','',/missing MIT notice/],
 ['licenses.txt','=== lib/src/z80/mul.s ===','',/missing SDCC file/],
 ['licenses.txt','8-Bit Bluff  •  Texas Hold’em  •  v','8-Bit Bluff  •  Texas Hold’em  •  v0',/credits version/],
 ['fixture.rom','','harmless fixture',/unexpected file/]
]){
 const copy=new Map(files)
 copy.set(name,(copy.get(name)||'').replace(from,to))
 assert.throws(()=>verify(copy),reason)
}
console.log('Distribution, runtime requests, licences, linked sources and six controlled failures passed')
