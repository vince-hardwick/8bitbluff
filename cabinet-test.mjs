// Drive the native menus and read the same picture the player sees.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {controls,awards,raster,stageMatchPoint} from './tools/spectrum-test.mjs'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
let m
const {hit,until,label}=controls(()=>m)
const cabinet=50
function boot(save){
 m=new Spectrum(tape)
 if(save)m.saved.set(save)
 until(1)
}

boot()
const blank=m.saved.slice()
hit('L',7)
const board=m.screen.slice()
hit('T',cabinet)
label(12,12,'SEAT 1')
label(80,12,'HANDS')
label(204,12,'0/32')
label(12,144,'WIN A POT')
label(12,156,'LOCKED',1)
label(12,177,'1/2 PAGE   3/4 AWARD')
hit(' ',7)
assert.deepEqual(m.screen,board)
assert.deepEqual(m.saved,blank)
console.log('Records opens the current cabinet and returns without changing the profile')

const names=['HANDS','MILESTONES','RIVALS','EVENTS']
const last=['ROYAL FLUSH','WIN A LEAGUE TITLE','BEAT IVY','WIN CLEAN SWEEP']
hit('A',49);hit('2',49)
const list=m.screen.slice()
label(108,177,'T TROPHIES')
hit('T',cabinet)
label(80,12,names[1])
label(12,144,'WIN 3 HANDS IN A ROW')
hit('3',cabinet)
label(12,144,last[1])
for(const page of [2,3,0,1]){
 hit('2',cabinet)
 label(80,12,names[page])
 label(12,144,last[page])
}
hit('1',cabinet);hit('4',cabinet)
label(12,144,'WIN A POT')
hit(' ',49)
assert.deepEqual(m.screen,list)
hit(' ',7)
assert.deepEqual(m.screen,board)
const sorted=blank.slice()
const seat2Titles=22+77+21,seat2Hands=awards.hands+4
sorted[seat2Titles]=1 // Lead the standings and qualify for the match award.
sorted[seat2Hands]=1 // Also own the first pot medal.
boot(sorted)
const saved=m.saved.slice()
hit('L',7);hit('1',10)
const record=m.screen.slice()
hit('T',cabinet)
label(12,12,'SEAT 2')
label(204,12,'2/32')
label(12,156,'EARNED',1)
hit('4',cabinet);label(12,156,'LOCKED',1)
hit(' ',10)
assert.deepEqual(m.screen,record)
hit(' ',7);hit('T',cabinet)
label(12,12,'SEAT 1');label(204,12,'0/32')
assert.deepEqual(m.saved,saved)
console.log('Page and award wrap, sorted seats, exact return and status passed')

// Read each 32 x 32 exhibit independently of its surrounding selection
// frame. A single saved award should light up exactly one position.
function exhibit(i){
 const x=16+64*(i%4),y=i<4?40:88
 const bytes=[],inks=new Set()
 for(let j=0;j<32;j++)for(let k=0;k<4;k++){
  const pattern=m.screen[raster(x+8*k,y+j)]
  const attr=m.screen[6144+32*((y+j)>>3)+(x>>3)+k]
  if(pattern)inks.add(attr&7)
  bytes.push(pattern,attr)
 }
 assert(bytes.some((v,i)=>!(i&1)&&v),'Missing exhibit '+i)
 return {image:Buffer.from(bytes).toString('hex'),inks}
}
function openCase(save,page){
 boot(save);hit('L',7);hit('T',cabinet)
 for(let p=0;p<page;p++)hit('2',cabinet)
}
const art=new Set()
for(let page=0;page<4;page++){
 openCase(blank,page)
 const shadows=Array.from({length:8},(_,i)=>exhibit(i))
 for(const shadow of shadows)assert.deepEqual([...shadow.inks],[1])
 for(let i=0;i<8;i++){
  const save=blank.slice()
  save[awards.hands+page]=1<<i
  openCase(save,page)
  for(let j=0;j<8;j++){
   const item=exhibit(j)
   if(j!==i)assert.equal(item.image,shadows[j].image)
   else{
    assert(item.inks.size>=2,'Expected a colourful prize')
    art.add(item.image)
   }
  }
  assert.deepEqual(m.saved,save)
 }
}
assert.equal(art.size,32)
console.log('All 32 awards have distinct artwork and replace only their own silhouette')

// The first three hands, first match and first rival are all new at once.
const s=JSON.parse(readFileSync('tools/symbols.json'))
boot()
hit(' ',2)
stageMatchPoint(m,s,true)
hit('C',9)
const paid=m.saved.slice()
hit('A',49);hit('T',cabinet)
label(12,156,'NEW',1)
for(let i=0;i<3;i++)label(25+64*i,73,'NEW',1)
hit('2',cabinet)
label(153,73,'NEW',1)
hit('2',cabinet)
label(25,73,'NEW',1)
hit(' ',49);hit(' ',9)
assert.deepEqual(m.saved,paid)
hit('L',7);hit('2',10);hit('T',cabinet)
label(12,12,'SEAT 2');label(12,156,'LOCKED',1)
boot(paid);hit('L',7);hit('T',cabinet)
label(12,156,'EARNED',1)
label(27,73,'01',1)
assert.deepEqual(m.saved,paid)
console.log('New awards span three pages, stay with the winner and clear on reload')

// On a later hand, the only new goal can lie partway down a page.
const almost=blank.slice()
almost[awards.hands]=7
boot(almost);hit(' ',2)
stageMatchPoint(m,s,true)
hit('C',9);hit('A',49);hit('T',cabinet)
label(80,12,'MILESTONES')
label(12,144,'WIN A MATCH')
label(12,156,'NEW',1)
console.log('After a hand the initial selection points at the new award')

boot()
hit(' ',2)
hit('L',7)
const prior=m.saved.slice()
const mem=m.readMemory.bind(m)
m.readMemory=a=>{
 if(a===s.h+2||a===s.h+3||(a>=s.deck&&a<s.deck+52))assert.fail('Cabinet read private cards')
 return mem(a)
}
const frames=hit('T',cabinet)
const step=hit('4',cabinet)
hit('2',cabinet);hit(' ',7)
m.readMemory=mem
hit(' ',2)
assert.deepEqual(m.saved,prior)
console.log('Private cards and active decision preserved. Opening and selection frames',frames,step)
