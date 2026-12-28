import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {faces} from './tools/tiles.js'
import {best} from './tools/kev.js'
import {checkedFlop,replayDeal} from './tools/spectrum-test.mjs'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
const s=JSON.parse(readFileSync('tools/symbols.json'))
let m=new Spectrum(tape)
const panel=()=>m.readMemory(0x5b13)
function writeWord(a,n){
 m.writeMemory(a,n&255);m.writeMemory(a+1,n>>8)
}
function hit(key,mode){
 if(key){m.key(key,true);m.frame();m.key(key,false);m.frame()}
 for(let i=0;i<450;i++){
  if(panel()===mode&&!m.readMemory(0x5b02))return i
  m.frame()
 }
 assert.fail('After '+key+' expected panel '+mode+' got '+panel())
}
const raster=(x,y)=>((y&192)<<5)|((y&7)<<8)|((y&56)<<2)|(x>>3)
function label(x,y,value,size=0){
 const font=faces[size]
 for(const ch of String(value)){
  const i=(ch.charCodeAt(0)-32)*8
  assert(font[i])
  for(let dy=0;dy<7-size*2;dy++)for(let dx=0;dx<font[i];dx++){
   const bit=m.screen[raster(x+dx,y+dy)]&(128>>((x+dx)&7))
   if(!!bit!==!!(font[i+dy+1]&(128>>dx)))assert.fail(value+' at '+(x+dx)+','+(y+dy))
  }
  x+=font[i]
 }
}
function totals(...values){
 values.forEach((n,i)=>label([8,40,80,120,152,208][i],24,n))
}
function balances(you,cpu){
 label(72,152,you)
 label(136,152,cpu)
}
hit(null,1)
hit(' ',2)
label(112,185,'G',1)
label(122,185,'GRAPH',1)
const before=m.screen.slice(),profile=m.saved.slice()
hit('G',39)
totals(0,0,0,0,0,0)
balances(2000,2000)
hit(' ',2)
assert.deepEqual(m.screen,before)
assert.deepEqual(m.saved,profile)
const fold=hit('F',9)+2
assert(fold<=50,'First fold took '+fold+' frames, compared with 50 in v21')
label(122,185,'GRAPH',1)
hit('G',39)
// The uncalled half of the big blind was returned before payment.
totals(1,0,1,0,0,20)
balances(1990,2010)
console.log('Match opening, fold and net pot passed')

const column=(x,y)=>m.screen[raster(x,y)]
function selected(x){
 assert.equal(column(x,50),0x7e,'top of the gold marker')
 assert.equal(m.screen[6144+32*6+(x>>3)],70)
}
label(8,152,1)
label(192,152,'CPU +20')
selected(136)
assert.equal(column(136,120),0x7e)
assert.equal(m.screen[6144+32*15+17],67)
const afterFold=m.screen.slice()
const previous=hit('1',39)+2
assert(previous<=10,'Moving one hand took '+previous+' frames')
balances(2000,2000)
label(8,152,'START')
label(192,152,'LEVEL')
selected(112)
hit('2',39)
assert.deepEqual(m.screen,afterFold)
console.log('Graph direction, lead, marker and hand navigation passed')

// Feed native end-of-hand results into the tape to cover a full ring
// without having to wait for thousands of real-time deals.
function results(from,to){
 const saved={...m.cpu.regs},page=m.page
 m.writePort(0x7ffd,24)
 const r=m.cpu.regs
 r.iff1=r.iff2=r.halted=0
 for(let i=from;i<=to;i++){
  writeWord(s.stack,1000+i%2500);writeWord(s.stack+2,3000-i%2500)
  m.writeMemory(s.winner,0);m.writeMemory(s.folded,255);writeWord(s.lastPot,100)
  r.pc=s.recordStats
  m.cpu.pushWord(0x3fff)
  for(let j=0;r.pc!==0x3fff;j++){
   assert(j<2000)
   m.cpu.step()
  }
 }
 Object.assign(r,saved)
 m.writePort(0x7ffd,24|page)
 m.tStateCount=0
}
hit(' ',9)
results(2,2049)
hit('G',39)
totals(2049,2048,1,0,2048,100)
label(8,152,2049)
balances(3049,951)
label(176,169,'LAST 2048',1)
hit('3',39)
label(8,152,2019)
balances(3019,981)
hit('4',39)
label(8,152,2049)
hit('5',39)
selected(8)
hit('1',39)
label(8,152,2)
balances(1002,2998)
hit('0',39)
selected(240)
label(8,152,2049)
balances(3049,951)
const next=hit('1',39)+2
selected(232)
assert(next<=10,'Moving on a full graph took '+next+' frames')
console.log('Hand step including key press on short and full graphs (frames)',previous,next)
console.log('The latest 2048 results are browsable, totals include older hands')
hit(' ',9)
results(2050,65536)
hit('G',39)
totals(65535,65534,1,0,65534,100)
label(8,169,'STATS FULL AT 65535',1)
label(8,152,65535)
balances(1535,2465)
hit('5',39)
label(8,152,63488)
balances(1988,2012)
console.log('The 16-bit match limit leaves the last complete graph intact')

// Put both players at the last river call. The tape still transfers
// the chips, evaluates the showdown and handles the match result.
function showdown(total,board,prompt){
 const holes=[12,25,37,50] // two aces against two kings
 holes.forEach((card,i)=>m.writeMemory(s.h+i,card))
 board.forEach((card,i)=>m.writeMemory(s.board+i,card))
 for(const [key,value] of Object.entries({street:5,visibleBoard:5,stage:3,left:43,acted:1}))m.writeMemory(s[key],value)
 writeWord(s.myscore,best([...holes.slice(0,2),...board]))
 writeWord(s.stack,10);writeWord(s.stack+2,0);writeWord(s.current,0);writeWord(s.current+2,10)
 for(const a of [s.price,s.high,s.minimum,s.ceiling])writeWord(a,10)
 writeWord(s.pot,total-10)
 hit('C',prompt)
 label(122,185,'GRAPH',1)
 const save=m.saved.slice()
 hit('G',39)
 label(152,16,'SHOWDOWNS',1)
 assert.deepEqual(m.saved,save)
}
hit(' ',9);hit('S',14);hit('N',8);hit('Y',2)
hit('G',39)
totals(0,0,0,0,0,0)
hit(' ',2)
showdown(4000,[1,2,3,4,5],9) // seven-high straight flush on the board
totals(1,0,0,1,1,4000)
balances(2000,2000)
hit(' ',9);hit('G',39)
totals(1,0,0,1,1,4000)
hit(' ',9);hit('S',14);hit('T',8);hit('Y',56)
hit('G',21);hit('7',22);hit('\r',8);hit('Y',33)
const lowBoard=[0,15,43,32,8]
showdown(19998,lowBoard,30)
totals(1,1,0,0,1,19998)
balances(19998,0)
label(192,152,'YOU +19998')
hit(' ',30);hit(' ',24)
const final=m.screen.slice()
hit('G',39)
totals(1,1,0,0,1,19998)
hit(' ',24)
assert.deepEqual(m.screen,final)
hit('\r',33);hit('G',39)
totals(0,0,0,0,0,0)
balances(9999,9999)
console.log('Restart, board split, result replay, largest showdown and event retry passed')

hit(' ',33);hit('S',23);hit('T',8);hit('Y',56)
hit('G',21);hit('1',22);hit('\r',8);hit('Y',33)
showdown(4000,lowBoard,30)
hit(' ',30);hit(' ',25);hit('\r',33);hit('G',39)
totals(0,0,0,0,0,0)
hit(' ',33);hit('S',23);hit('X',8);hit('Y',21)
hit('3',22);hit('\r',33);hit('G',39)
balances(100,3900)
label(192,152,'CPU +3800')
hit(' ',33);hit('S',23);hit('X',8);hit('Y',21)
hit('6',22);hit('\r',26)
const blind=m.screen.slice()
hit('G',39);hit(' ',26)
assert.deepEqual(m.screen,blind)
console.log('New tournament round, unequal stacks and Flying Blind passed')

// An ordinary deal with postflop sampling in progress. Watch the
// keyboard path into the graph for reads of either hidden CPU card.
m=new Spectrum(tape)
hit(null,1)
replayDeal(m,checkedFlop)
hit(' ',2);hit('C',13+64)
const read=m.readMemory.bind(m)
const word=a=>read(a)+256*read(a+1)
assert.equal(read(s.street),3)
for(let i=0;i<150&&word(s.tries)<32;i++)m.frame()
const samples=word(s.tries)
assert(samples>=32)
const state=()=>[...m.saved,word(s.pot),word(s.price),word(s.stack),word(s.stack+2),
 ...Array.from({length:52},(_,i)=>read(s.deck+i))]
const deal=state()
m.readMemory=a=>{
 if(a===s.h+2||a===s.h+3)assert.fail('Graph read a hidden hole card')
 return read(a)
}
hit('G',39)
totals(0,0,0,0,0,0)
balances(2000,2000)
const frozen=word(s.tries)
assert(frozen>=samples)
for(let i=0;i<50;i++)m.frame()
assert.equal(word(s.tries),frozen)
m.readMemory=read
hit(' ',13+64)
assert(word(s.tries)>=frozen)
assert.deepEqual(state(),deal)
console.log('Hidden cards, postflop samples, wager, deck and profile preserved')
