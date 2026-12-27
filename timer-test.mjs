import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {faces} from './tools/tiles.js'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
const symbols=JSON.parse(readFileSync('tools/symbols.json'))
const setting=429
let m
const read=a=>m.readMemory(a)
const panel=()=>read(0x5b13)
const advance=n=>{for(let i=0;i<n;i++)m.frame()}
function boot(save){
 m=new Spectrum(tape)
 if(save)m.saved.set(save)
 advance(65)
 assert.equal(panel(),1)
}
function hit(key,mode){
 m.key(key,true);m.frame();m.key(key,false);m.frame()
 for(let i=2;i<350;i++){
  if(read(0x5b13)===mode&&!read(0x5b02))return i
  m.frame()
 }
 assert.fail('After '+key+' expected '+mode+' got '+read(0x5b13))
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

boot()
hit('S',5)
const old=m.saved.slice()
for(const seconds of [0,10,20,30,60,0]){
 if(seconds||m.saved[setting])hit('D',5)
 label(149,80,'TIMER')
 label(201,80,seconds?seconds+'S':'OFF')
 assert.equal(m.saved[setting],seconds)
}
assert.deepEqual(m.saved,old)
hit('D',5)
const timed=m.saved.slice()
boot(timed)
hit('S',5)
label(201,80,'10S')
const damaged=timed.slice()
damaged[setting]=255
boot(damaged)
assert.deepEqual(m.saved,old)
console.log('Decision clock presets, persistence and invalid setting recovery passed')

const word=name=>read(symbols[name])+256*read(symbols[name]+1)
const balance=()=>[word('stack'),read(symbols.stack+2)+256*read(symbols.stack+3)]
function until(mode,limit=360){
 for(let i=0;i<=limit;i++){
  if(panel()===mode&&!read(0x5b02))return i
  m.frame()
 }
 assert.fail('Expected prompt '+mode+', got '+panel())
}
boot(old)
hit(' ',2)
advance(520)
assert.equal(panel(),2,'Untimed play waits for input')
boot(timed)
hit(' ',2)
assert.equal(word('price'),10)
advance(499)
assert.equal(panel(),2,'Early timeout')
m.frame()
until(9)
assert.equal(read(symbols.folded),0,'The player must fold when facing a bet')
assert.deepEqual(balance(),[1990,2010])
console.log('Untimed play waits, timed small blind folds after ten seconds')

const openWithOuts=13|64
boot(timed)
hit(' ',2)
hit('C',openWithOuts)
assert.equal(read(symbols.street),3)
assert.equal(word('price'),0)
const chips=balance()
advance(499)
assert.equal(panel(),openWithOuts)
assert.equal(read(symbols.street),3)
m.frame()
until(openWithOuts)
assert.equal(read(symbols.street),4,'Timeout should check through to turn')
assert.deepEqual(balance(),chips)
console.log('Free check on the flop preserves both stacks')

const colour=(x,y)=>m.screen[6144+y*32+x]
function clock(n){
 label(50,112,n+'S')
 for(const x of [5,6,7])assert.equal(colour(x,14),n<=5?80:112,'Timer colour at '+n)
}
boot(timed)
hit(' ',2)
clock(10)
advance(60)
clock(9)
advance(180)
clock(6)
advance(18)
clock(5)
advance(200)
clock(1)
console.log('Whole seconds and final five-second warning passed')

for(const numeric of [false,true]){
 boot(timed)
 hit(' ',2)
 let elapsed=hit('R',3)+hit('A',3)
 if(numeric)elapsed+=hit('N',4)+hit('8',4)
 advance(275-elapsed)
 clock(5)
 advance(224)
 assert.equal(panel(),numeric?4:3)
 m.frame()
 until(9,140)
 assert.deepEqual(balance(),[1990,2010],'No unfinished raise should be committed')
 assert.equal(read(symbols.folded),0)
}
console.log('Preset and numeric bet editors count down and discard unfinished raises')

for(const [key,mode] of [['H',19],['G',39],['O',40],['L',7],['S',14]]){
 boot(timed)
 hit(' ',2)
 hit('C',openWithOuts)
 advance(172)
 clock(7)
 hit(key,mode)
 const previous=m.screen.slice()
 advance(530)
 assert.equal(panel(),mode,key+' should pause the decision')
 assert.deepEqual(m.screen,previous,key+' should be undisturbed by the clock')
 if(key==='L'){hit('1',10);hit(' ',7)}
 if(key==='S')hit('D',14)
 hit(' ',openWithOuts)
 clock(7)
 advance(310)
 assert.equal(read(symbols.street),3)
 advance(25)
 until(openWithOuts)
 assert.equal(read(symbols.street),4)
 clock(key==='S'?20:10)
}
console.log('Help, Graph, Outs, Records and Setup pause the current clock and preserve fractions')

boot(timed)
hit(' ',2);hit('C',openWithOuts)
advance(60)
clock(9)
advance(198)
clock(5)
assert(word('tries')>100,'Odds keep refining during the countdown')
console.log('Warning appears promptly while odds refine')

for(let id=1;id<=8;id++){
 const group=id===6?26:33
 boot(timed)
 hit('G',21);hit(String(id),22);hit('\r',group)
 clock(10)
 const [a,b]=balance(),pot=word('pot')
 advance(218)
 hit('S',23)
 advance(518)
 assert.equal(panel(),23)
 hit(' ',group)
 clock(6)
 advance(265)
 assert.equal(panel(),group)
 until(id===6?32:31,160)
 assert.equal(read(symbols.folded),0)
 assert.deepEqual(balance(),[a,b+pot])
 assert.equal(m.saved[setting],10)
}
console.log('All eight event clocks suspend, resume and expire with the correct payout')

for(const limit of [20,30,60]){
 const save=timed.slice()
 save[setting]=limit
 boot(save)
 hit(' ',2)
 clock(limit)
 advance(50*limit-1)
 clock(1)
 assert.equal(panel(),2)
 m.frame()
 until(9)
 assert.deepEqual(balance(),[1990,2010])
}
console.log('All longer limits expire at their own deadline')

// Enter one scan before expiry, then on the deadline itself.
for(const at of [498,499]){
 boot(timed)
 hit(' ',2)
 advance(at)
 m.key('C',true);m.frame();m.key('C',false)
 if(at===498){
  until(openWithOuts)
  assert.equal(read(symbols.street),3)
  clock(10)
 }else{
  until(9)
  assert.deepEqual(balance(),[1990,2010])
 }
}
boot(timed)
hit(' ',2)
advance(260)
hit('B',2);hit('M',2)
hit('R',3);hit('N',4);hit(' ',3);hit(' ',2)
until(9,315)
assert.deepEqual(balance(),[1990,2010])
console.log('Last legal input, expiry priority and no time gained by toggling or cancelling passed')

for(const free of [false,true]){
 boot(timed)
 hit(' ',2)
 if(free)hit('C',openWithOuts)
 hit('R',3)
 hit('A',3)
 advance(500)
 label(109,144,'TIME UP')
 label(free?100:103,160,free?'AUTO CHECK':'AUTO FOLD')
 if(free){
  until(openWithOuts)
  assert.equal(read(symbols.street),4)
  assert.deepEqual(balance(),[1980,1980])
 }else until(9)
}
console.log('Automatic check and fold are announced even from the bet editor')

boot(old)
hit('H',20);hit('3',20)
label(87,17,'SETUP D TIMER. AUTO CHECK OR FOLD',1)
console.log('Native Help explains the timer and automatic action')

// Start from the same deal and change only the next decision's limit.
function flopSamples(enabled){
 boot(old)
 hit(' ',2);hit('S',14)
 if(enabled)hit('D',14)
 hit(' ',2);hit('C',openWithOuts)
 if(enabled)clock(10)
 advance(400)
 return {cards:[read(symbols.h),read(symbols.h+1),...Array.from({length:3},(_,i)=>read(symbols.board+i))],samples:word('tries')}
}
const normal=flopSamples(false),running=flopSamples(true)
assert.deepEqual(running.cards,normal.cards)
console.log('Odds samples over eight seconds on the same flop',normal.samples,running.samples)
assert(running.samples>=0.97*normal.samples,'Clock redraws should preserve odds throughput')
