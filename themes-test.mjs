import {saveOffsets,checkTrim} from './tools/spectrum-test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'

const tape=readFileSync('dist/8BitBluff.tap')
const symbols=JSON.parse(readFileSync('tools/symbols.json'))
const FELT=saveOffsets.theme
function boot(save){
 const m=new Spectrum(tape)
 if(save)m.saved.set(save)
 for(let i=0;i<60;i++)m.frame()
 assert.equal(m.readMemory(0x5b13),1)
 return m
}
let m=boot()
function hit(key,mode){
 m.key(key,true);m.frame();m.key(key,false);m.frame();m.frame()
 for(let i=0;i<400;i++){
  if(m.readMemory(0x5b13)===mode&&!m.readMemory(0x5b02))return
  m.frame()
 }
 assert.fail('Key '+key+' expected '+mode+' got '+m.readMemory(0x5b13))
}
const attr=(x,y)=>m.screen[6144+32*y+x]
// Read the actual ULA colour cells, including both dividers end to end.
function check(t){
 checkTrim(m.screen)
 const rail=[4,69,70,70,71][t], rule=[1,5,2,3,7][t]
 if(t){
  for(const y of [16,22])for(let x=0;x<32;x++)assert.equal(attr(x,y),rule)
  assert.equal(attr(1,6),[0,8,16,24,0][t])
 }
 assert.equal(attr(0,7),rail)
}
function hand(){
 return ['btn','street','h','board','deck','stack','pot','hand','price','blind'].map(key=>{
  const n=({h:4,board:5,deck:52,stack:4,btn:1,street:1})[key]||2
  return Array.from({length:n},(_,i)=>m.readMemory(symbols[key]+i))
 })
}
hit('S',5)
const before=m.saved.slice()
assert.equal(before[FELT],0)
hit('0',38)
const cards=()=>[6,7,8,9,10].flatMap(y=>[2,7,12].flatMap(x=>[0,1,2,3].map(i=>attr(x+i,y))))
const original=cards()
for(let t=0;t<5;t++){
 hit(String(t+1),38);check(t)
 assert.deepEqual(cards(),original)
 assert.deepEqual(m.saved,before)
}
hit(' ',5)
assert.deepEqual(m.saved,before)
hit('0',38);hit('4',38);hit('\r',5)
const saved=before.slice()
saved[FELT]=3
assert.deepEqual(m.saved,saved)
m=boot(saved)
assert.deepEqual(m.saved,saved)
hit(' ',2);check(3)
const first=hand()
for(let t=0;t<5;t++){
 hit('S',14);hit('0',38);hit(String(t+1),38);hit('\r',14);hit('\r',2)
 assert.equal(m.saved[FELT],t)
 assert.deepEqual(hand(),first)
 check(t)
}
hit('S',14);hit('T',8);hit('Y',56);hit('G',21);hit('1',22);hit('\r',8);hit('Y',33)
check(4)
saved[FELT]=255
assert.deepEqual(boot(saved).saved,before)
console.log('Five table themes, preview, cancel, apply, save, recovery, mid-hand and event play passed')
