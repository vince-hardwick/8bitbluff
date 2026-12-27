// Optional cross-release check. Run from a clone containing the v16 release.
// Both games execute in the same emulator with the same deterministic inputs.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {Spectrum,FRAME} from './src/machine.js'
import {best} from './tools/kev.js'
const baseline='v16'
const prior=path=>execFileSync('git',['show',baseline+':'+path])
const current=path=>fs.readFileSync(path)
const tap='dist/HeadsUpHoldEm128K.tap'
function boot(read,profile){
 const m=new Spectrum(read(tap)),r=m.cpu.regs
 if(profile)m.saved.set(profile)
 const panel=()=>m.banks[5][0x1b13]
 const frames=[]
 function wait(k,mode){
  let n=0
  if(k){
   m.key(k,true);m.frame();m.key(k,false);m.frame();n=2
  }
  while(r.im!==2||panel()!==mode||m.banks[5][0x1b02]){
   if(++n>600)throw Error('Timeout at key '+k+', waiting for panel '+mode)
   m.frame()
  }
  frames.push(n)
 }
 wait('',1)
 return {m,r,frames,wait}
}
const profile=boot(prior)
profile.wait('S',5);profile.wait('5',5)
profile.wait('\r',2);profile.wait('F',9)
const save=profile.m.saved.slice()
assert.equal(save[12],2)
assert.equal(save[22+7],1)
assert.deepEqual(boot(current,save).m.saved,save)
console.log('v16 setup and completed hand survived reload in all 512 profile bytes')
function run(read){
 const s=JSON.parse(read('tools/symbols.json'))
 const {m,r,wait,frames}=boot(read)
 const screens=[m.screen.slice()]
 for(const [k,mode] of [['S',5],['T',8],['Y',1],['G',21],['1',22],['\r',33],['S',23],['T',8],['Y',1],[' ',2]]){
  wait(k,mode)
  if([5,1,21,22].includes(mode)){
   const image=m.screen.slice()
   // Setup now has a line-up arrow and keeps the character names
   // and style in separate colour rows. The new Table setting uses row 10.
   if(mode===5){
    for(const [x,y,w] of [[30,5,1],[8,6,5],[8,7,5],[23,6,7],[23,7,7],[23,8,7],[2,10,13]]){
     const base=(y&24)*256+(y&7)*32+x
     for(let j=base;j<base+2048;j+=256)image.fill(0,j,j+w)
     image.fill(0,6144+y*32+x,6144+y*32+x+w)
    }
   }
   screens.push(image)
  }
 }
 const times={},moves=[]
 const put=(addr,...data)=>data.forEach((b,i)=>m.writeMemory(addr+i,b))
 const word=a=>m.readMemory(a)+256*m.readMemory(a+1)
 // Measure from the same raster phase. Disable interrupts for individual
 // routines. The full keyboard sequence above keeps interrupts enabled.
 function call(target,bank,offset=0){
  m.writePort(0x7ffd,24+bank)
  r.iff1=r.iff2=r.halted=0;r.a=r.l=0;r.sp=0xbff0;r.pc=target
  m.cpu.pushWord(0x3fff)
  m.tStateCount=offset
  let elapsed=-offset
  while(r.pc!==0x3fff){
   m.cpu.step()
   if(m.tStateCount>=FRAME){m.tStateCount-=FRAME;elapsed+=FRAME}
   if(elapsed>9000000||r.sp<0xbe00)throw Error('Time or stack exceeded')
  }
  return elapsed+m.tStateCount
 }
 function record(key,cycles){(times[key]??=[]).push(cycles)}
 for(let i=0;i<40;i++){
  record('background',call(0x605e,6,Math.round(i*FRAME/40)))
  if(!i)screens.push(m.banks[5].slice(0,6912))
 }
 let seed=4001
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=0;i<500;i++){
  for(let j=0;j<9;j++){
   const k=j+random(52-j)
   ;[deck[j],deck[k]]=[deck[k],deck[j]]
  }
  put(s.h,...deck.slice(0,2));put(s.board,...deck.slice(2,7));put(s.trial,...deck.slice(0,9))
  for(const n of [5,6,7]){
   put(s.street,n-2)
   record('score'+n,call(s.score,6))
   assert.equal(r.de,best(deck.slice(0,n)))
  }
  record('compare',call(s.compare,7))
  const a=best(deck.slice(0,7)),b=best(deck.slice(2,9))
  assert.equal(r.a,a===b?2:a<b?1:0)
  if(i>=48)continue
  // One random hand on each street at each skill and opponent.
  const skill=i%3,opponent=Math.floor(i/3)%4,stage=Math.floor(i/12)
  call(s.resetLine,1)
  put(s.lib+12,skill);put(s.lib+21,opponent)
  put(s.h+2,deck[0],deck[1]);put(s.street,stage?stage+2:0)
  put(s.stage,stage);put(s.actor,1);put(s.btn,0)
  for(const [key,value] of Object.entries({blind:20,pot:120,price:0,high:0,minimum:20,ceiling:2000})){
   put(s[key],value&255,value>>8)
  }
  put(s.raises,0);put(0x5b06,i+1,2,3,4)
  record('strategy'+skill,call(s.strategy,6))
  assert.equal(word(s.tries),[32,96,192][skill])
  moves.push([r.a,r.a===82?word(s.desired):0,word(s.successful),word(s.split),
   skill===2?m.readMemory(s.rangeEq):0])
 }
 return {screens,frames,times,moves}
}
const old=run(prior),now=run(current)
assert.deepEqual(now.screens,old.screens)
assert.deepEqual(now.moves,old.moves)
console.log('Matching pictures, menu screens, 48 decisions and simulation results')
console.log('Frames for boot, S T Y G 1 Enter S T Y Space',old.frames,now.frames)
assert(now.frames.every((n,i)=>n<=old.frames[i]))
const mean=a=>Math.round(a.reduce((x,y)=>x+y)/a.length)
for(const [key,a] of Object.entries(now.times)){
 const b=old.times[key]
 console.log(key,a.length,'samples, mean Z80 T-states',mean(b),'to',mean(a))
 assert(a.every((n,i)=>n<=b[i]),key+' slowdown')
}
