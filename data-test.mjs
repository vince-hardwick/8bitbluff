import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum,FRAME} from './src/machine.js'
import {controls,stageMatchPoint} from './tools/spectrum-test.mjs'

const tape=readFileSync('dist/8BitBluff.tap')
let m=new Spectrum(tape)
const {hit,until,label}=controls(()=>m)
until(1)
label(176,185,'D DATA',1)
const title=m.screen.slice(),original=m.saved.slice()
hit('D',52)
label(16,24,'PLAYER')
label(28,128,'SAVE')
label(148,128,'LOAD')
hit(' ',1)
assert.deepEqual(m.screen,title)
assert.deepEqual(m.saved,original)
console.log('Data opens from the title and returns without dealing')
hit('D',52)
hit('1',54)
label(16,64,'START RECORDING')
hit(' ',52)
assert.deepEqual(m.saved,original)
hit('2',54)
label(16,64,'INSTANT LOAD? ENTER ONLY',1)
label(16,80,'OTHERWISE START PLAYBACK FIRST',1)
hit(' ',52)
console.log('Recorder prompt and safe cancellation passed')
const headerBytes=Uint8Array.of(3,...Buffer.from('BLUFF DATA'),182,0,0,128,0,128)

// Browser requests pass through the same game prompts and staged record.
const web=new Spectrum(tape)
const browser=controls(()=>web)
browser.until(1)
web.enableFiles()
browser.hit('D',53)
browser.label(28,128,'EXPORT')
browser.label(148,128,'IMPORT')
const download=web.exportTape()
assert.deepEqual(download,packaged(original))
console.log('Browser download matches the Spectrum cassette format')

// Produce a standard-speed EAR signal from an independent TAP fixture.
function block(flag,bytes){
 const raw=Uint8Array.of(flag,...bytes)
 return Uint8Array.of(...raw,raw.reduce((a,b)=>a^b))
}
function pulsesFor(blocks){
 let t=0
 const signal=[]
 function pulse(width){signal.push(t);t+=width}
 for(const bytes of blocks){
  for(let n=0;n<(bytes[0]?3223:8063);n++)pulse(2168)
  pulse(667);pulse(735)
  for(const byte of bytes)for(let bit=128;bit;bit>>=1){
   const w=byte&bit?1710:855
   pulse(w);pulse(w)
  }
  pulse(FRAME*50)
 }
 return signal
}

function packaged(player){
 return Uint8Array.of(19,0,...block(0,headerBytes),184,0,...block(255,[2,179,0,...player]))
}
const other=original.slice()
other.set(Buffer.from('MORGAN'),22)
other[71]=4;other[21]=3;other[123]=30;other[138]=6
other[13]=1;other[14]=0
other.set([8,2,3,15,32,17,4],124)
other.set([96,234],29);other.set([16,39],31);other.set([80,195],35);other.set([16,39],67);other[45]=3
other.set([32,78,16,39],41)
other[107]=1;other[134]=7;other[137]=1
for(const key of ['N',' ','Y']){
 web.importTape(packaged(other))
 browser.hit('2',55)
 browser.label(16,56,'PLAYER');browser.label(176,56,'MORGAN')
 browser.label(176,88,'60000');browser.label(176,120,'10000')
 assert.deepEqual(web.saved,original)
 browser.hit('X',55)
 browser.hit(key,53)
 assert.deepEqual(web.saved,key==='Y'?other:original)
}
assert.deepEqual(web.exportTape(),packaged(other))
function reject(bytes){
 web.importTape(bytes)
 browser.hit('2',53)
 browser.label(16,152,'INVALID DATA')
 assert.deepEqual(web.saved,other)
}
const previousHeader=Uint8Array.of(3,...Buffer.from('HOLD DATA '),182,0,0,128,0,128)
reject(Uint8Array.of(19,0,...block(0,previousHeader),...download.slice(21)))
for(const file of [tape,download.slice(1),Uint8Array.of(...download,0),new Uint8Array(169)])reject(file)
for(const i of [2,20,23,206]){
 const damaged=download.slice()
 damaged[i]^=1
 reject(damaged)
}
for(const [i,v] of [[3,0],[4,80],[14,0],[16,1],[24,1],[25,140],[26,1]]){
 const damaged=download.slice()
 damaged[i<21?20:206]^=damaged[i]^v
 damaged[i]=v
 reject(damaged)
}
for(const [i,v] of [[0,1],[177,1],[2,0],[4,10],[7,255],[11,255],[12,3],[13,2],[14,2],[15,2],[16,7],
 [20,8],[21,5],[22,0],[22,64],[28,65],[71,8],[99,161],[100,1],[123,15],[124,10],[125,4],[126,8],
 [127,1],[138,8],[39,1],[35,1],[67,1],[45,1],[51,1],[55,75],[53,1],[58,255]]){
 const invalid=original.slice()
 invalid[i]=v
 reject(packaged(invalid))
}
console.log('Wrong tapes, truncation, bad checksums, invalid fields and future versions rejected')
browser.hit(' ',1);browser.hit('S',5)
browser.label(84,16,'MORGAN')
console.log('Imported player confirmed only with Y and exported unchanged')

// Lifetime counters in v33 are 16-bit. Play hand 65,536 and import
// the actual export from that hand after rebooting.
const full=original.slice()
full.set([255,255],29);full[31]=1;full.set([254,255],35);full[67]=1;full[45]=1
m=new Spectrum(tape)
m.saved.set(full);until(1);m.enableFiles()
hit(' ',2);hit('F',9);hit('S',14);hit('T',8);hit('Y',56)
hit('D',53)
const wrapped=m.saved.slice(),backup=m.exportTape()
assert.equal(wrapped[29]+256*wrapped[30],0)
m=new Spectrum(tape)
until(1);m.enableFiles();hit('D',53)
m.importTape(backup);hit('2',55)
label(16,136,'NO GAME',1);label(176,136,'RESUME',1)
hit('Y',53)
assert.deepEqual(m.saved,wrapped)
console.log('After hand 65,536 the saved counters still round-trip')
for(const [i,v] of [[139,11],[140,4],[141,0],[143,0],[146,255],[151,3],[152,8],[153,0],[155,11],[157,21],[159,4],[161,0],[162,1],[163,2],[164,2],[165,2],[167,1],[173,2]]){
 const invalid=wrapped.slice()
 if(i===153)invalid[154]=0
 invalid[i]=v
 m.importTape(packaged(invalid));hit('2',53);label(16,152,'INVALID DATA')
 assert.deepEqual(m.saved,wrapped)
}
console.log('Impossible saved matches rejected without touching the current game')
// A blur or periodic autosave can occur on any frame during a showdown.
m=new Spectrum(tape)
until(1);m.enableFiles();hit(' ',2)
stageMatchPoint(m,JSON.parse(readFileSync('tools/symbols.json')),true)
const snapshots=[],opening=m.saved.slice()
const frame=m.frame.bind(m)
m.frame=()=>{frame();if(m.readyToSave)snapshots.push(m.saved.slice())}
hit('C',9)
assert(snapshots.length&&snapshots.at(-1)[29]===1)
for(const snapshot of snapshots)
 assert.deepEqual(snapshot,snapshot[29]?m.saved:opening,'partial payout exposed to automatic saving')
console.log('Every saveable showdown frame has the complete previous or next record')
m=new Spectrum(tape)
until(1);hit(' ',2);hit('F',9);hit('S',14);hit('T',8);hit('Y',56)
const recorded=m.saved.slice()
hit('D',52)

// Optional real-time cassette test with a local original 128K BASIC ROM.
// After the game boots, run the ROM and measure edges at MIC and EAR.
function recorder(machine,rom){
 let elapsed=0,output=0,input=0,index=0,signal=[]
 const edges=[],write=machine.writePort.bind(machine),read=machine.readPort.bind(machine)
 const time=()=>elapsed+machine.tStateCount
 const memory=machine.readMemory.bind(machine)
 machine.readMemory=a=>a<16384?rom[a]:memory(a)
 machine.writePort=(p,v)=>{
  if(!(p&1)&&(v&8)!==output){edges.push(time());output=v&8}
  write(p,v)
 }
 machine.readPort=p=>{
  while(time()>=signal[index]){input^=64;index++}
  return read(p)|input
 }
 machine.frame=()=>{
  machine.cpu.maskableInterrupt()
  while(machine.tStateCount<FRAME)machine.cpu.step()
  elapsed+=FRAME
  machine.tStateCount-=FRAME
 }
 return {edges,play(pulses){
  input=index=0
  signal=pulses.map(t=>time()+FRAME*25+t)
 }}
}
function decode(edges){
 const widths=edges.slice(1).map((t,i)=>t-edges[i])
 let pos=0
 return [19,184].map(count=>{
  while(pos<widths.length&&widths[pos]>800)pos++
  assert(pos>=3000&&pos<widths.length,'missing pilot or sync')
  pos+=2
  return Uint8Array.from({length:count},()=>{
   let byte=0
   for(let j=0;j<8;j++){
    const sum=widths[pos++]+widths[pos++]
    assert(sum>1500&&sum<3800,'invalid pulse pair '+sum)
    byte=byte*2+Number(sum>2500)
   }
   return byte
  })
 })
}
if(process.env.SPECTRUM_ROM){
 const deck=recorder(m,readFileSync(process.env.SPECTRUM_ROM))
 hit('1',54)
 m.key('\r',true);m.frame();m.key('\r',false);until(52,650)
 const [header,body]=decode(deck.edges)
 assert.equal(header.reduce((a,b)=>a^b),0)
 assert.deepEqual(header,block(0,headerBytes))
 assert.equal(body.reduce((a,b)=>a^b),0)
 assert.deepEqual(body.slice(0,-1),Uint8Array.of(255,2,179,0,...recorded))
 label(16,152,'STOP TAPE')
 console.log('ROM recording decoded to BLUFF DATA and exact player bytes')
 const pulses=deck.edges.map(t=>t-deck.edges[0])
 hit(' ',56);hit('S',5);hit('2',6)
 for(const k of 'ACE')hit(k,6)
 hit('\r',5);hit('T',8);hit('Y',56)
 const prior=m.saved.slice()
 assert.notDeepEqual(prior,recorded)
 function load(signal,mode){
  hit('2',54)
  deck.play(signal)
  m.key('\r',true);m.frame();m.key('\r',false);until(mode,700)
 }
 hit('D',52)
 load(pulses,55)
 label(16,56,'ACE');label(176,56,'PLAYER')
 assert.deepEqual(m.saved,prior)
 hit('N',52)
 assert.deepEqual(m.saved,prior)
 load(pulses,55)
 hit('Y',52)
 assert.deepEqual(m.saved,recorded)
 hit(' ',56);hit(' ',57);label(24,88,1990);label(152,120,2);hit(' ',56);hit('D',52)
 console.log('Recorded signal played back through the ROM, preview, cancellation and replacement passed')
 const signal=(save)=>pulsesFor([block(0,headerBytes),block(255,[2,179,0,...save])])
 const corrupt=prior.slice()
 corrupt[71]=8 // impossible portrait, but both tape checksums are good
 load(signal(corrupt),52)
 label(16,152,'INVALID DATA')
 assert.deepEqual(m.saved,recorded)
 console.log('A checksummed tape with invalid fields leaves the record intact')
 const damaged=block(255,[2,179,0,...prior])
 damaged[33]^=1
 load(pulsesFor([block(0,headerBytes),damaged]),52)
 label(16,152,'LOAD FAILED')
 assert.deepEqual(m.saved,recorded)
 // Press Space during the pilot, while the ROM owns the keyboard.
 for(const operation of ['1','2']){
  hit(operation,54)
  deck.play(pulses)
  m.key('\r',true);m.frame();m.key('\r',false)
  for(let n=0;n<40;n++)m.frame()
  m.key(' ',true)
  until(52,410)
  m.key(' ',false)
  label(16,152,operation==='1'?'SAVE STOPPED':'LOAD FAILED')
  assert.deepEqual(m.saved,recorded)
  m.frame()
 }
 load(pulsesFor([packaged(other).slice(2,21),packaged(other).slice(23)]),55)
 hit('Y',52)
 assert.deepEqual(m.saved,other)
 hit(' ',1);hit(' ',2)
 console.log('Bad checksum and interrupted transfers kept progress, browser tape loaded into play')
}
