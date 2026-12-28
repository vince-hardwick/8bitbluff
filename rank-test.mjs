import {gameTape} from './tools/spectrum-test.mjs'
// Slow release check. Run on the shipped Z80 image, with no ROM calls
// after boot. The independent reference scorer is test-only.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Spectrum} from './src/machine.js'
import {five,best} from './tools/kev.js'

const s=JSON.parse(fs.readFileSync('tools/symbols.json'))
const m=new Spectrum(fs.readFileSync(gameTape))
for(let i=0;i<50;i++)m.frame()
const cpu=m.cpu,r=cpu.regs
r.iff1=r.iff2=r.halted=0
function check(cards,ref){
 m.writeMemory(s.street,cards.length-2)
 for(let i=0;i<cards.length;i++)m.writeMemory(i<2?s.h+i:s.board+i-2,cards[i])
 r.pc=s.score;r.sp=0xbff0;r.a=0
 cpu.pushWord(0x3fff)
 m.tStateCount=0
 while(r.pc!==0x3fff){
  cpu.step()
  if(m.tStateCount>10000)throw Error('Slow or invalid score '+cards)
 }
 if(r.de!==ref)throw Error('Cards '+cards+' expected '+ref+' got '+r.de)
}
let count=0
const seen=new Set()
for(let i=0;i<48;i++)for(let j=i+1;j<49;j++)for(let k=j+1;k<50;k++)
 for(let l=k+1;l<51;l++)for(let o=l+1;o<52;o++){
  const ref=five(i,j,k,l,o)
  check([i,j,k,l,o],ref)
  count++
  seen.add(ref)
  if(count%500000===0)console.log('Checked',count)
 }
assert.equal(count,2598960)
assert.equal(seen.size,7462)
console.log('Every five-card deal and all 7462 scores match')

// Enumerate every legal rank multiset as mixed suits, avoiding flushes.
// For five or more distinct ranks, also cover the possible made flushes.
for(const n of [6,7]){
 let checked=0
 function visit(ranks=[],start=0){
  if(ranks.length<n){
   for(let i=start;i<13;i++)if(ranks.at(-4)!==i)visit([...ranks,i],i)
   return
  }
  const mixed=ranks.map((r,i)=>r+13*(i%4))
  check(mixed,best(mixed));checked++
  if(new Set(ranks).size<5)return
  const flush=ranks.map((r,i)=>r+13*(i-ranks.indexOf(r)))
  check(flush,best(flush));checked++
 }
 visit()
 console.log(checked,'rank patterns including flush variants for',n,'cards passed')
}
