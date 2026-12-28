import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Spectrum,display} from './src/machine.js'
import {faces as fonts,rankTiles} from './tools/tiles.js'
import {best,five,subsets} from './tools/kev.js'

const tape=fs.readFileSync('dist/HeadsUpHoldEm128K.tap')
const symbols=JSON.parse(fs.readFileSync('tools/symbols.json','utf8'))
const {score,street,board,h,compare,trial,stack,pot,handDone,deck,tries,successful,split,simStart,sample}=symbols
const m=new Spectrum(tape),cpu=m.cpu,r=cpu.regs
function run(n){for(let i=0;i<n;i++)m.frame()}
function press(k,frames=40){m.key(k,true);run(3);m.key(k,false);run(frames)}
const byte=a=>m.readMemory(a),word=a=>byte(a)+byte(a+1)*256
const set=(a,arr)=>arr.forEach((v,i)=>m.writeMemory(a+i,v))
const get=(a,n)=>Array.from({length:n},(_,i)=>byte(a+i))
// The three ten-character Spectrum filenames spell the title in load order.
const name="HEADS UP HOLD 'EM 128K"
assert.equal([0,2,4].map(i=>m.tape[i].subarray(2,12).toString().trimEnd()).join(' '),name)
assert(m.tape[1].includes(name))
assert.equal(m.tape[3].length,6912+2)
for(const i of [0,2,4]){
 assert.equal(m.tape[i].length,19)
 assert.equal(m.tape[i].readUInt16LE(12),m.tape[i+1].length-2)
}
// Start with dirty memory so a dependency on blank banks cannot hide.
const collection=m.banks[3]
collection.fill(0xa5)
const loading=m.screen.slice()
for(let i=0;i<50&&byte(0x5b13)!==1;i++)m.frame()
assert.equal(byte(0x5b13),1)
const original=m.screen.slice()
assert.notDeepEqual(original,loading)
assert.equal(m.block,m.tape.length)
assert.equal(m.block,14)
// Only the artwork and code should load. The drawing resources are
// copied on first use, and the unused bytes must remain untouched.
const expected=new Uint8Array(16384).fill(0xa5)
expected.set(m.tape[12].subarray(1,-1))
expected.set(m.tape[13].subarray(1,-1),0x2400)
assert.deepEqual(collection,expected)
assert.equal(r.im,2)
assert.equal(m.ula,7)
assert.equal(word(0x5e00),0x58ab)
assert.deepEqual(m.screen,original)
assert.deepEqual(m.banks[5].subarray(0,6912),original)
const pixels=new Uint8ClampedArray(320*240*4)
display(m.screen,m.border,0,pixels)
assert.equal(pixels[3],255)
assert(pixels.some((x,i)=>x>0&&i%4!==3))
console.log('Tape checksums, paging, IM2 and loading screen passed')
let countFlips=0
const mmWrite=m.writeMemory.bind(m),io=m.writePort.bind(m)
m.writeMemory=(addr,value)=>{
 if((addr&16383)<6912&&(addr>=16384&&addr<32768&&m.ula===5||addr>=49152&&m.page===m.ula)){
  throw Error('Visible bitmap/attribute write at '+addr.toString(16))
 }
 mmWrite(addr,value)
}
m.writePort=(port,v)=>{
 const prev=m.ula
 io(port,v)
 if(m.ula!==prev){
  assert(m.tStateCount<14361,'late flip at '+m.tStateCount)
  if(m.ula===7)assert.deepEqual(m.screen,m.banks[5].subarray(0,6912),'partial screen mirror mismatch')
  countFlips++
 }
}
press('S')
const old=m.saved.slice()
press('5')
assert.equal(m.saved[12],2) // expert persists even before dealing
press('5');press('5')
assert.deepEqual(m.saved,old)
press('Q',6) // Inspect the first bass attack before the short release.
assert(m.ay[8]&&m.ay[9])
run(34)
press('Q')
assert.equal(m.ay[8],0)
press('\r',110)
assert.equal(word(stack)+word(stack+2)+word(pot),4000)
assert.equal(word(pot),30)
assert.equal(new Set(get(deck,52)).size,52)
assert.equal(word(symbols.price),10)
assert.equal(word(symbols.minimum),40)
assert.equal(word(tries),0,'opening odds need no samples')
// Help uses the evaluator's idle scratch area. It must not consume the
// shuffled deck, change the wager or disturb opening odds.
const beforeGuide={cards:get(deck,52),seat:get(h,4),pot:word(pot),samples:word(tries),save:m.saved.slice()}
press('H')
assert.equal(byte(0x5b13),19)
const pausedSamples=word(tries)
assert.equal(pausedSamples,beforeGuide.samples)
press('2');press('3');press('1')
assert.equal(word(tries),pausedSamples)
press(' ')
assert.equal(byte(0x5b13),2)
assert.deepEqual(get(deck,52),beforeGuide.cards)
assert.deepEqual(get(h,4),beforeGuide.seat)
assert.deepEqual(m.saved,beforeGuide.save)
assert.equal(word(pot),beforeGuide.pot)
assert.equal(word(tries),pausedSamples)
press('R');press('A');press(' ')
press('F',70)
assert.equal(byte(handDone),1)
assert.equal(word(pot),0)
assert.equal(word(stack),1990)
assert.equal(word(stack+2),2010)
const save=m.saved.slice()
const other=new Spectrum(tape)
other.saved.set(save)
for(let i=0;i<60;i++)other.frame()
assert.deepEqual(other.saved,save)
for(const [k,panel] of [['H',20],['2',20],['1',20],[' ',2]]){
 other.key(k,true);other.frame();other.key(k,false)
 for(let i=0;i<125;i++)other.frame()
 assert.equal(other.readMemory(0x5b13),panel)
}
assert.deepEqual(other.saved,save)
console.log('Keyboard, AY, setup, dealing, progressive odds, bet editor, fold, refund and records reload passed')
// Script hands through the unmodified keyboard path.
for(let i=0;i<6;i++){
 press(' ',180)
 for(let j=0;j<10&&!byte(handDone);j++){
  if(i===4||i===1){press('R',25);press('A',25);press('\r',510)}
  else press('C',235)
 }
 run(120)
 assert.equal(byte(handDone),1)
 assert.equal(word(stack)+word(stack+2)+word(pot),4000)
 assert.equal(word(pot),0)
 if(byte(street)===5)assert.equal(word(symbols.myscore),best([...get(h,2),...get(board,5)]))
}
console.log('Six additional hands passed, including maximum raises and chip conservation')
assert(countFlips>100)
console.log(countFlips+' screen changes before the active picture and no writes to visible cells')
m.writeMemory=mmWrite;m.writePort=io
// Direct calls are confined to the test process. The browser never calls
// these functions or reads symbols. Use the normal SDCC register ABI.
function call(pc,a=0){
 r.iff1=r.iff2=r.halted=0;r.sp=0xbff0;r.a=a;r.pc=pc
 cpu.pushWord(0x3fff)
 let lim=1500000
 while(r.pc!==0x3fff&&--lim)cpu.step()
 assert(lim,'routine did not return')
 m.tStateCount=0
}
function nativeScore(cards){
 set(street,[cards.length-2]);set(h,cards.slice(0,2));set(board,cards.slice(2))
 call(score)
 return r.de
}
const seen=new Uint8Array(7463)
let count=0
for(let i=0;i<48;i++)for(let j=i+1;j<49;j++)for(let k=j+1;k<50;k++)
 for(let l=k+1;l<51;l++)for(let o=l+1;o<52;o++){
  const ref=five(i,j,k,l,o)
  if(!seen[ref]){
   assert.equal(nativeScore([i,j,k,l,o]),ref,'Kev rank '+ref)
   seen[ref]=1;count++
  }
 }
assert.equal(count,7462)
console.log('All 7,462 distinct five-card values passed via native direct evaluator')
let seed=700
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
const pack=Array.from({length:52},(_,i)=>i)
for(let n=0;n<4000;n++){
 for(let i=0;i<9;i++){
  const j=i+random(52-i)
  ;[pack[i],pack[j]]=[pack[j],pack[i]]
 }
 const deal=pack.slice(0,9)
 m.writePort(0x7ffd,31);set(trial,deal);call(compare)
 const a=best(deal.slice(0,7)),b=best(deal.slice(2,9))
 assert.equal(r.a,a===b?2:a<b?1:0,'compare '+deal)
 if(n<100)assert.equal(nativeScore(deal.slice(0,7)),a)
}
console.log('4,000 native simulation comparisons and 100 best-of-seven showdowns passed')
// Enumerate the same river both on the Z80 and in a test-only oracle.
function beginSim(who,n,other){
 r.l=n;m.writeMemory(0xbff0,other)
 call(simStart,who);m.writePort(0x7ffd,31)
}
for(const river of [[0,3,8,9,10,11,12],[51,11,22,48,35,0,24],[9,8,31,2,12,27,47]]){
 set(h,river.slice(0,2));set(board,river.slice(2))
 beginSim(0,5,0)
 const unseen=pack.filter(c=>!river.includes(c))
 assert.deepEqual(get(symbols.pool,45).sort((a,b)=>a-b),unseen.slice().sort((a,b)=>a-b))
 const pairs=new Set();let w=0,t=0,k=0
 const hero=best(river)
 for(let i=0;i<44;i++)for(let j=i+1;j<45;j++){
  call(sample,5)
  pairs.add(get(trial+7,2).sort((a,b)=>a-b).join(","))
  const cpu=best([...river.slice(2),unseen[i],unseen[j]])
  if(hero<cpu)w++
  if(hero===cpu)t++
  k++
 }
 assert.equal(pairs.size,990)
 assert.equal(word(tries),k);assert.equal(word(successful),w);assert.equal(word(split),t)
}
// Both perspectives must exclude just the public board and their own
// hole cards, regardless of the cards stored in the other player's hand.
set(h,[15,33,8,19]);set(board,[42,43,51,0,1])
for(const who of [0,1])for(const n of [0,3,4]){
 beginSim(who,n,0)
 assert.equal(byte(symbols.poolN),50-n)
 const publicCards=[...get(h+2*who,2),...get(board,n)]
 const allowed=pack.filter(c=>!publicCards.includes(c)).sort((a,b)=>a-b)
 assert.deepEqual(get(symbols.pool,50-n),allowed)
 for(let i=0;i<100;i++){
  call(sample,n)
  assert.equal(new Set(get(trial,9)).size,9)
 }
}
// Expert spreads samples over a shuffled ring on every street. Verify
// both the candidate distribution and each completed nine-card deal.
set(0x5e0c,[2])
for(const n of [0,3,4,5]){
 beginSim(1,n,0)
 const pairs=new Set(),frequency=Array(52).fill(0)
 for(let i=0;i<192;i++){
  call(sample,n)
  const d=get(trial,9)
  assert.deepEqual(d.slice(0,n+2),[8,19,...get(board,n)])
  assert.equal(new Set(d).size,9)
  const a=best(d.slice(0,7)),b=best(d.slice(2))
  assert.equal(r.a,a===b?2:a<b?1:0)
  frequency[d[7]]++;frequency[d[8]]++
  pairs.add(d.slice(7).sort((a,b)=>a-b).join(','))
 }
 assert.equal(pairs.size,192)
 const counts=frequency.filter(Boolean)
 assert.equal(counts.length,50-n)
 assert(Math.max(...counts)-Math.min(...counts)<=2)
}
console.log('768 distinct Expert trials across four streets, blockers, results and runouts passed')
beginSim(0,4,1)
assert.equal(byte(symbols.poolN),44)
const rivers=[]
for(let i=0;i<44;i++){call(sample,4);rivers.push(byte(trial+6))}
assert.equal(new Set(rivers).size,44)
console.log('Three exhaustive river distributions, 44-card all-in runout and hidden-card isolation passed')
const putWord=(addr,n)=>set(addr,[n&255,n>>8])
putWord(pot,70);putWord(symbols.price,15);putWord(symbols.high,40)
putWord(symbols.ceiling,1900);putWord(symbols.blind,20)
set(street,[4]);set(symbols.stage,[2]);set(board,[7,29,42,38,6])
// With identical public inputs and entropy the CPU must reach the same
// decision and tally even if the human cards are replaced.
for(let face=0;face<8;face++)for(let level=0;level<3;level++){
 set(0x5e15,[face])
 set(0x5e0c,[level])
 const results=[]
 for(const hand of [[0,1],[11,12]]){
  set(h,[...hand,22,34]);set(0x5b06,[29,36,187,9])
  call(symbols.strategy)
  results.push([r.a,word(tries),word(successful),word(split)])
 }
 assert.deepEqual(results[0],results[1])
 assert.equal(results[0][1],[32,96,192][level])
}
set(0x5e15,[0])
// Read the actual ULA bitmap, including text that shares bytes and
// crosses the two discontinuities in the Spectrum's scanline layout.
const raster=(x,y)=>((y&192)<<5)|((y&7)<<8)|((y&56)<<2)|(x>>3)
const point=(screen,x,y)=>!!(screen[raster(x,y)]&(128>>(x&7)))
const advance=(s,size)=>[...s].reduce((n,c)=>n+fonts[size][(c.charCodeAt(0)-32)*8],0)
function expectPixels(screen,x,y,s,size=0){
 const f=fonts[size]
 assert(x>=0&&x+advance(s,size)<=256&&y+7-2*size<=192,s+' out of bounds')
 for(const c of s){
  const i=(c.charCodeAt(0)-32)*8
  assert(f[i],'missing glyph '+c)
  for(let dy=0;dy<7-2*size;dy++)for(let dx=0;dx<f[i];dx++){
   if(point(screen,x+dx,y+dy)!==!!(f[i+1+dy]&(128>>dx)))
    assert.fail(s+' at pixel '+(x+dx)+','+(y+dy))
  }
  x+=f[i]
 }
}
function expectCentred(screen,y,s,size=0){
 expectPixels(screen,128-(advance(s,size)>>1),y,s,size)
}
function expectTile(screen,col,row,tile){
 for(let i=0;i<8;i++)assert.equal(screen[raster(col*8,row*8+i)],tile[i],'tile at '+col+','+row)
}
const screen=m.banks[5]
m.writePort(0x7ffd,30)
for(const size of [0,1]){
 assert(advance('I',size)<advance('W',size))
 assert.equal(advance('1',size),advance('0',size))
 for(let dx=0;dx<8;dx++){
  call(0x6055)
  const y=dx%2?126:62,x=40+dx,s='WI10.J'
  set(0x5b40,[x,y]);set(0x5b0b,[69+size*128])
  for(const ch of s)call(0xe153,ch.charCodeAt(0))
  assert.equal(byte(0x5b40),x+advance(s,size))
  expectPixels(screen,x,y,s,size)
  for(let dy=0;dy<7-2*size;dy++){
   assert(!point(screen,x-1,y+dy)&&!point(screen,x+advance(s,size),y+dy))
   for(let k=0;k<advance(s,size)-1;k++)
    assert.equal(screen[6144+32*((y+dy)>>3)+((x+k)>>3)],69)
  }
 }
}
assert.deepEqual(rankTiles[8],[0,78,202,74,74,74,74,238])
console.log('Both proportional fonts passed all eight x offsets across scanline boundaries')

for(const [cards,label] of [
 [[0,2,5,10,24],'FLUSH DRAW  9 OUTS'],
 [[0,14,29,43,8],'INSIDE STRAIGHT  4 OUTS'],
 [[4,18,32,46,11],'OPEN STRAIGHT  8 OUTS'],
 [[2,3,4,5,24],'FLUSH + STRAIGHT   15 OUTS'],
 [[0,13,1,14,2,15],'FULL HOUSE DRAW  6 OUTS']
]){
 putWord(symbols.myscore,nativeScore(cards))
 m.writePort(0x7ffd,30)
 call(0x6055);call(symbols.target)
 expectCentred(screen,153,label,1)
}
console.log('CPU isolation at all three levels and five draw messages in screen RAM passed')
// Compare the actual rank strip and explanation on the ULA against the
// strongest five-card subset. No reliance on the Z80's mask ordering here.
const rankChars='23456789TJQKA'
function referenceRanks(cards,score){
 const indexes=subsets[7].find(ix=>five(...ix.map(i=>cards[i]))===score)
 const rr=indexes.map(i=>cards[i]%13)
 const count=x=>rr.filter(y=>x===y).length
 rr.sort((a,b)=>count(b)-count(a)||b-a)
 if(rr.join(',')==='12,3,2,1,0')rr.push(rr.shift())
 return rr
}
const categories=['HIGH CARD','ONE PAIR','TWO PAIR','THREE OF A KIND','STRAIGHT','FLUSH','FULL HOUSE','FOUR OF A KIND','STRAIGHT FLUSH','ROYAL FLUSH']
const category=score=>categories[[6185,3325,2467,1609,1599,322,166,10,1].filter(limit=>score<=limit).length]
const rotateTile=tile=>tile.slice().reverse().map(b=>parseInt(b.toString(2).padStart(8,'0').split('').reverse().join(''),2))
function checkShowdown(deal,why){
 const cards=[deal.slice(0,2),deal.slice(2,4)].map(c=>[...c,...deal.slice(4)])
 const scores=cards.map(best)
 const winner=scores[0]===scores[1]?2:+(scores[0]>scores[1])
 set(h,deal.slice(0,4));set(board,deal.slice(4));set(street,[5])
 set(symbols.stage,[3]);set(symbols.visibleBoard,[5]);set(handDone,[1])
 set(symbols.folded,[255]);set(symbols.winner,[winner])
 putWord(symbols.myscore,scores[0]);putWord(symbols.cpuscore,scores[1])
 call(symbols.draw);call(symbols.showdown)
 assert.equal(m.page,6)
 assert.equal(byte(symbols.winner),winner)
 // Enumerating the 21 physical subsets, board first, is independent of
 // the native algorithm which reconstructs the five from ranked masks.
 const lit=new Set()
 for(let p=0;p<2;p++){
  let bits=0
  if(winner===p||winner===2){
   const map=[4,5,6,7,8,2*p,2*p+1]
   const choice=subsets[7].find(ix=>five(...ix.map(i=>deal[map[i]]))===scores[p])
   for(const i of choice){bits|=1<<i;lit.add(map[i])}
  }
  assert.equal(byte(symbols.winningMask+p),bits,'selected five for '+p+' in '+deal)
 }
 for(const [i,c] of deal.entries()){
  const big=i>=4,x=big?2+5*(i-4):12+4*(i%2),y=big?6:i>=2?1:12
  const attr=6144+y*32+x,colour=byte(0x5e10+Math.floor(c/13))
  assert.equal(screen[attr],(lit.has(i)?112:56)+colour,'corner '+i)
  assert.equal(screen[attr+33],(lit.has(i)?120:56)+colour,'pip '+i)
  assert.equal(screen[attr+1],lit.has(i)?126:56,'gold border '+i)
  if(lit.has(i))expectTile(screen,x+1,y,[255,255,0,0,0,0,0,0])
 }
 const ranks=cards.map((c,i)=>referenceRanks(c,scores[i]))
 for(let p=0;p<2;p++){
  expectPixels(screen,51,136+8*p,category(scores[p]))
  for(let i=0;i<5;i++)expectTile(screen,22+2*i,17+p,rankTiles[ranks[p][i]])
 }
 // Full-sized cards and hole cards must both show a real inverted 10.
 for(const [i,c] of deal.entries()){
  if(c%13!==8)continue
  const big=i>=4,x=big?2+5*(i-4):12+4*(i%2),y=big?6:i>=2?1:12
  expectTile(screen,x,y,rankTiles[8])
  expectTile(screen,x+(big?3:2),y+(big?4:3),rotateTile(rankTiles[8]))
 }
 const same=category(scores[0])===category(scores[1])
 const firstDiff=ranks[0].findIndex((r,i)=>ranks[1][i]!==r)
 if(!same)why??=category(scores[winner])+' BEATS '+category(scores[1-winner])
 if(why)expectCentred(screen,153,why,1)
 else assert(screen.slice(6144+19*32,6144+20*32).includes(69))
 if(same&&winner!==2){
  assert.equal(byte(symbols.decider),firstDiff)
  assert.equal(m.banks[5][6144+32*(17+winner)+22+firstDiff*2],112)
 }
}
const testDeals=[
 ['Ad 5c Qs Qh Ac 2c 3c 4c 9h','STRAIGHT FLUSH BEATS ONE PAIR'],
 ['As Jh Ah Jd Ad Ac 8h 8c 2s','SAME BEST FIVE RANKS'],
 ['Kh Qd Ah Kd 9h Ts Jc Qs Ks','ACE HIGH BEATS KING HIGH'],
 ['Ac Kc As Ad Qc Jc Tc Ah 3s','ROYAL FLUSH BEATS THREE OF A KIND'],
 ['9c 8c 7h 7s 7c 6c 5c 7d 2s','STRAIGHT FLUSH BEATS FOUR OF A KIND'],
 ['As 9c Ks Th Qd Jc 7s 5h 2d','HIGH CARD  ACE BEATS KING'],
 ['As 9c Ks 3h Qd Qs 9h 8h 2d','TWO PAIR BEATS ONE PAIR'],
 ['6s 6c 5s 5h Kd Jh 8d 3c 2d','PAIR  SIXES BEAT FIVES'],
 ['As 9c Ks 3h Qd Qs 8s 7h 2d','ACE KICKER BEATS KING'],
 ['9c 4c 8s 3h Qd Qs Ah Kh 2d','NINE KICKER BEATS EIGHT'],
 ['Ks Kc As Ac 8d 8c Qs 7h 3s','HIGH PAIR  ACES BEAT KINGS'],
 ['Kd Qd Kc Jc Kh Qh Js 7c 3s','LOW PAIR  QUEENS BEAT JACKS'],
 ['As 9c Kc 8d Qd Qs 7s 7c 2d','ACE KICKER BEATS KING'],
 ['Ac Kc Ah Qh As Ad 8s 6s 2d','KING KICKER BEATS QUEEN'],
 ['As 8s 6d 9c 2d 3h 4s 5d Qs','SIX HIGH BEATS FIVE HIGH'],
 ['4c Jh 5c Qh Ac Kc 9c 7c 2d','FLUSH  FIVE BEATS FOUR'],
 ['Kh Kd Qh Qc As Ah Ac 7d 2s','PAIR  KINGS BEAT QUEENS'],
 ['Ad 4c 8s 4h As Ah 8c 8d 2s','TRIPS  ACES BEAT EIGHTS'],
 ['Kh 2d Qs 3d As Ad Ac Ah 4s','KING KICKER BEATS QUEEN'],
 ['Ac Js 6c Kh 2c 3c 4c 5c Qd','SIX HIGH BEATS FIVE HIGH'],
 ['Ac 2d 9c 6d Tc Jc Qc Kc 3s','ROYAL FLUSH BEATS STRAIGHT FLUSH'],
 ['Ad 2c Ac 3s Jh Qd Tc Ks 4d','SAME BEST FIVE RANKS'],
 ['7h 2h 9d 8s Tc Jc Qc Kc Ac','BOTH PLAY THE BOARD']
]
// Native screen tests also cover a five-digit estimate, the two exact
// enumerations and the different meanings of committed chips vs call cost.
set(0x5e0f,[1]);set(handDone,[0]);set(symbols.actor,[0])
set(symbols.lastMove,[82]);set(symbols.lastWho,[1])
putWord(symbols.current,20);putWord(symbols.current+2,60)
for(const [known,exposed,n,mode] of [[3,0,16384,'EST'],[5,0,990,'EXACT'],[4,1,44,'EXACT']]){
 set(street,[known]);set(symbols.stage,[known-2]);set(symbols.visibleBoard,[known])
 set(symbols.locked,[exposed]);set(symbols.left,[48-known])
 putWord(tries,n);putWord(successful,11);putWord(split,2)
 call(symbols.draw);call(symbols.odds)
 expectPixels(screen,16,145,mode+' '+n,1)
 expectPixels(screen,101,145,(48-known)+' DECK',1)
 if(exposed)expectPixels(screen,187,145,' '.repeat(20),1)
 else expectPixels(screen,187,145,(50-known)+' UNSEEN',1)
 if(!exposed){
  call(symbols.calculate);call(symbols.details);call(symbols.actions)
  expectCentred(screen,161,'CPU RAISES',1)
  expectPixels(screen,89,168,'C')
  expectPixels(screen,101,168,'CALL 40')
  expectPixels(screen,40,33,'BET 60',1)
  expectPixels(screen,40,121,'BET 20',1)
  assert.equal(m.banks[5][6144+32*12+5],104)
 }
}
console.log('Native action text, active seat, committed chips, call price, odds and deck counts passed')
// The player sees the full starting distribution immediately, even
// after a previous street left an unrelated estimate on the screen.
set(street,[0]);set(symbols.stage,[0]);set(symbols.locked,[0]);set(symbols.left,[48])
for(const [a,b,win,tie] of [[12,25,85,1],[11,12,66,2],[25,11,64,2]]){
 set(h,[a,b])
 call(symbols.assistance)
 expectPixels(screen,16,145,'TABLE',1)
 expectPixels(screen,16,136,'WIN '+win+'%')
 expectPixels(screen,187,136,'SPLIT '+tie+'%')
 expectPixels(screen,101,136,'LOSE '+(100-win-tie)+'%')
 assert.equal(word(tries),0)
}
console.log('Instant native odds for aces, suited and offsuit ace-king passed')
const preShow=m.saved.slice()
for(const [description,why] of testDeals){
 const deal=description.split(' ').map(([r,s])=>13*'shcd'.indexOf(s)+rankChars.indexOf(r))
 assert.equal(new Set(deal).size,9)
 checkShowdown(deal,why)
 checkShowdown([...deal.slice(2,4),...deal.slice(0,2),...deal.slice(4)],why)
}
for(let n=0;n<500;n++){
 for(let i=0;i<9;i++){
  const j=i+random(52-i)
  ;[pack[i],pack[j]]=[pack[j],pack[i]]
 }
 checkShowdown(pack.slice(0,9))
}
assert.deepEqual(m.saved,preShow)
console.log('Showdown explanations, highlighted cards, wheel, kicker and split cases for both seats, and 500 random physical best-five displays passed')
// The panel selector is write-only as far as gameplay is concerned.
// Every page must be reachable by tapping ordinary keyboard keys.
const device=new Spectrum(tape)
const keyGroup=()=>device.banks[5][0x1b13]
const drive=n=>{for(let i=0;i<n;i++)device.frame()}
function hit(k,expected){
 device.key(k,true);drive(1);device.key(k,false);drive(2)
 let left=320
 while(left--&&(keyGroup()!==expected||device.banks[5][0x1b02]))drive(1)
 assert.equal(keyGroup(),expected,'keyboard panel after '+k)
}
drive(50)
assert.equal(keyGroup(),1)
hit('S',5);hit('2',6);hit('V',6);hit('I',6);hit('0',6);hit('N',6);hit('\r',5)
assert.deepEqual([...device.saved.slice(22,25)],[86,78,0])
const pending=i=>device.readMemory(symbols.choice+i)
const pendingWord=i=>pending(i)+256*pending(i+1)
function typeNumber(k,value,panel){
 hit(k,4)
 for(const digit of String(value))hit(digit,4)
 hit('\r',panel)
}
const menuText=(x,y,s,size=0)=>expectPixels(device.screen,x,y,s,size)
const menuHead=s=>menuText(248-advance(s,0),0,s)
menuText(29,72,'SHOW ODDS')
menuText(149,72,'CPU SKILL')
menuText(84,16,'VN')
expectCentred(device.screen,176,'  ENTER  PLAY  ')
hit('N',5) // no restart before the first hand
for(let i=1;i<=4;i++){
 hit('1',5)
 assert.equal(pending(18),i%4)
}
hit('3',5);hit('4',37)
menuHead('THE LINEUP')
const lineup=['REX','ACE','RUBY','DUKE','PEARL','SPIKE','TESS','IVY']
const traits=['TIGHT','BALANCED','AGGRESSIVE','TRAPPER','CALLER','MANIAC','ANALYTICAL','ADAPTIVE']
for(let i=0;i<8;i++){
 const x=(i%4)*64+32,y=i<4?64:144
 menuText(x-(advance(lineup[i],0)>>1),y,lineup[i])
 menuText(x-(advance(traits[i],1)>>1),y+11,traits[i],1)
}
hit('0',37);hit(' ',5);assert.equal(pending(19),0)
for(let i=0;i<8;i++){
 hit('4',37);hit(String(i+1),5)
 assert.equal(device.saved[21],i)
 menuText(197,49,lineup[i])
 assert.equal(device.screen[6144+6*32+25],67)
}
hit('4',37);hit(' ',5);assert.equal(device.saved[21],7)
const reloaded=new Spectrum(tape)
reloaded.saved.set(device.saved)
for(let n=0;n<60;n++)reloaded.frame()
assert.deepEqual(reloaded.saved,device.saved)
hit('4',37);hit('2',5)
for(let i=3;i<11;i++){
 hit('3',5);menuText(69,49,lineup[i%8])
}
menuText(69,49,'RUBY');menuText(197,49,'ACE')
hit('E',5)
assert.equal(pending(13),0)
assert.equal(pending(10),1)
hit('E',5);hit('W',5);assert.equal(pending(12),0);hit('W',5)
for(const [option,panel,offset,values] of [
 ['6',16,0,[5,10,25,50]],['7',17,4,[500,1000,2000,5000]]
]){
 for(let i=0;i<4;i++){
  hit(option,panel);hit(String(i+1),panel);hit('\r',5)
  assert.equal(pendingWord(offset),values[i])
  assert.equal(pendingWord(offset+2),values[i]*(panel===16?2:1))
 }
}
hit('6',16)
typeNumber('A',17,16);hit('\r',5)
assert.deepEqual([pendingWord(0),pendingWord(2)],[17,34])
hit('6',16);typeNumber('5',50,16);hit('\r',16)
expectCentred(device.screen,161,'SMALL MUST BE BELOW BIG',1)
typeNumber('5',11,16);typeNumber('6',40,16)
hit('A',4);hit(' ',16);hit('\r',5)
assert.deepEqual([pendingWord(0),pendingWord(2)],[11,40])
hit('7',17);typeNumber('A',10,17);hit('\r',17)
hit(' ',5);assert.equal(pendingWord(4),5000)
hit('7',17);typeNumber('A',1234,17);hit('\r',5)
assert.deepEqual([pendingWord(4),pendingWord(6)],[1234,1234])
hit('7',17);typeNumber('5',1500,17);typeNumber('6',1800,17);hit('\r',5)
assert.deepEqual([pendingWord(4),pendingWord(6)],[1500,1800])
hit('6',16);typeNumber('A',800,16);hit('\r',16);hit(' ',5)
typeNumber('8',0,5);menuText(132,128,'NEVER')
typeNumber('8',1,5);menuText(132,128,'1 HAND')
const suitInks=()=>[14,15,16,17].map(pending)
const schemes=[[0,2,0,2],[0,2,4,1],[0,0,0,0],[1,2,1,2]]
for(let i=0;i<4;i++){
 hit('9',18);hit(String(i+1),18);hit('\r',5)
 assert.deepEqual(suitInks(),schemes[i])
 assert.deepEqual([...device.screen.slice(6144+18*32+24,6144+18*32+28)],schemes[i].map(c=>c+120))
}
hit('9',18);hit('1',18);hit(' ',5)
assert.deepEqual(suitInks(),schemes[3])
hit('9',18)
for(const c of 'RTYU')hit(c,18)
hit('\r',5)
assert.deepEqual(suitInks(),[4,1,4,1])
menuText(132,144,'CUSTOM')
console.log('Profiles, characters, Show Odds, blind and stack presets, custom values, validation and suit previews passed')
// Choose the original three rags and catch the very first note.
hit('A',51);hit('2',51);hit('\r',5)
const musicRam=i=>device.banks[5][0x1b14+i]
device.key('Q',true);drive(1);device.key('Q',false)
for(let i=0;i<30&&!musicRam(0);i++)drive(1)
const period=v=>device.ay[2*v]+256*device.ay[2*v+1]
const playlist=[
 {name:'The Cut Card Rag',beat:[14,13],opening:[336,847],chords:114,peak:7},
 {name:'Double or Nothing',beat:[12,12],opening:[566,1131],chords:104,peak:7},
 {name:'Velvet Table',beat:[15,15],opening:[504,1270],chords:105,peak:6}
]
function checkOpening(song){
 assert.equal(musicRam(0),song.beat[0],song.name)
 assert.equal(musicRam(1),1,song.name)
 assert.deepEqual([period(0),period(1)],song.opening,song.name)
}
// Follow the two score streams in the tape. Check all three sounding
// pitches, including both sides of a grace note and every chord.
const musicWord=a=>device.banks[5][a-0x4000]+256*device.banks[5][a+1-0x4000]
const hzPeriod=n=>Math.round(1773400/16/(440*Math.pow(2,(n-34)/12)))
const harmony=['E3,G3','G3,C4','E3,Bb3','G3,B3','B3,D4','F3,B3','F3,A3','A3,C4','A3,Eb4','Fs3,A3','Fs3,C4','F3,A3','F3,C4','A3,Cs4','G3,Cs4','E3,A3','Ab3,D4','G3,B3','A3,Eb4','F3,Bb3','Bb3,D4','Ab3,C4','G3,Bb3','G3,Bb3']
const chordPitches=harmony.map(s=>s.split(',').map(n=>hzPeriod(1+'C Cs D Eb E F Fs G Ab A Bb B'.split(' ').indexOf(n.slice(0,-1))+12*(Number(n.at(-1))-2))))
let totalTicks=0
for(const song of playlist){
 checkOpening(song)
 const envelopes=[new Set(),new Set(),new Set()],sounding=[0,0,0]
 const ptr=musicWord(0x5b32)
 const score=addr=>device.banks[addr<0x8000?5:2][addr&16383]
 let stabs=0
 for(let step=0;step<256;step++){
  const lead=score(ptr+step),left=score(ptr+256+step),duration=song.beat[step&1]
  if(left>=128)stabs++
  for(let tick=duration;tick;tick--){
   const elapsed=duration-tick
   assert.equal(musicRam(1),(step+1)&255,song.name)
   assert.equal(musicRam(0),tick,song.name)
   if(lead){
    const offset=elapsed<2?[0,-1,0,1][lead>>6]:0
    assert.equal(period(0),hzPeriod((lead&63)+offset),song.name+' lead '+step)
    if((lead>>6)===2&&elapsed===(duration>>1))assert.equal(musicRam(2),1)
   }
   if(left>=128){
    assert.deepEqual([period(1),period(2)],chordPitches[left&127],song.name+' chord '+step)
    assert.equal(device.ay[10],Math.max(0,device.ay[9]-1))
   }else if(left)assert.equal(period(1),hzPeriod(left),song.name+' bass '+step)
   for(let v=0;v<3;v++){
    if(v===2&&song===playlist[0]&&step===0)continue // setup click
    const volume=device.ay[v+8]
    envelopes[v].add(volume)
    if(volume){
     const hz=1773400/16/period(v)
     assert(hz>=65&&hz<600,'unexpected pitch '+hz+' in '+song.name)
     sounding[v]++
    }
   }
   totalTicks++
   device.frame()
  }
 }
 assert.equal(stabs,song.chords)
 assert.equal(Math.max(...envelopes[0]),song.peak)
 assert.equal(Math.max(...envelopes[1]),7)
 assert.equal(Math.max(...envelopes[2]),5)
 assert(sounding[0]>2000&&sounding[1]>2000)
 assert.equal(sounding[2],song.chords*10)
}
checkOpening(playlist[0])
assert.equal(totalTicks,10368)
console.log('10,368 AY frames, three original rags, ornaments, two-note chords and playlist wrap passed')
function waitForChord(){
 for(let f=0;f<256;f++){
  device.frame()
  if(musicRam(4)&&device.ay[10])return
 }
 assert.fail('Missing offbeat chord')
}
waitForChord()
// An unassigned setup key makes the usual click without changing settings.
function click(){
 device.key('Z',true);drive(1);device.key('Z',false)
}
click()
drive(1)
assert.equal(musicRam(4),0)
assert.equal(device.ay[4],170)
assert.equal(device.ay[10],5)
drive(5)
assert.equal(device.ay[10],0)
waitForChord()
// Mute mid-chord, after the setup click also fades.
hit('Q',5);drive(20)
assert.equal(device.ay[8]+device.ay[9]+device.ay[10],0)
// Silence holds our place. Turning music back on continues at the next
// step even with an effect running on channel C at the song boundary.
const paused=musicRam(1)
drive(100)
assert.equal(musicRam(1),paused)
device.key('Q',true);drive(1);device.key('Q',false)
for(let i=0;i<30&&!musicRam(0);i++)drive(1)
assert.equal(musicRam(1),(paused+1)&255)
for(let n=0;n<3712&&(musicRam(1)!==0||musicRam(0)!==2);n++)drive(1)
click()
drive(1)
checkOpening(playlist[1])
assert.equal(period(2),170)
assert.equal(device.ay[10],5)
drive(5)
assert.equal(device.ay[10],0)
waitForChord()
hit('Q',5);drive(20)
assert.equal(device.ay[8]+device.ay[9]+device.ay[10],0)
hit('\r',2)
assert.equal(device.saved[4],40)
assert.equal(device.readMemory(pot),51)
assert.deepEqual([...device.saved.slice(16,20)],[4,1,4,1])
hit('R',3);hit('N',4);hit(' ',3);hit(' ',2)
hit('B',2);hit('H',19)
menuHead('HAND RANKINGS')
menuText(247-advance('SPACE BACK',1),185,'SPACE BACK',1)
const examples=[
 ['ROYAL FLUSH','AsKsQsJsTs'],['STRAIGHT FLUSH','9h8h7h6h5h'],
 ['FOUR OF A KIND','QcQdQsQh5c'],['FULL HOUSE','8s8h8dKcKh'],
 ['FLUSH','AdJd9d5d3d'],['STRAIGHT','Th9c8d7s6h'],
 ['THREE OF A KIND','7s7d7cAh4s'],['TWO PAIR','KsKh5c5d9s'],
 ['ONE PAIR','JdJcAs8h3c'],['HIGH CARD','AhQc9s6d2h']
]
for(const [i,[name,cards]] of examples.entries()){
 const y=2+i*2
 menuText(27,8*y,name)
 for(let j=0;j<5;j++){
  const x=17+j*3,s='shcd'.indexOf(cards[2*j+1])
  expectTile(device.screen,x,y,rankTiles[rankChars.indexOf(cards[2*j])])
  const a=0x1b00+8*(152+s)
  expectTile(device.screen,x+1,y,device.banks[6].subarray(a,a+8))
  for(let col=x;col<x+2;col++)
   assert.equal(device.screen[6144+32*y+col],120+device.saved[16+s])
 }
}
hit('2',19);menuHead('BREAKING TIES')
menuText(15,9,'HIGH   A K Q J 10 9 8 7 6 5 4 3 2   LOW')
menuText(140,120,'ACE BEATS KING')
assert.equal(device.screen[6144+32*15+8],112)
menuText(15,161,'6 5 4 3 2 BEATS 5 4 3 2 A')
hit('3',19);menuHead('HOW TO PLAY')
hit('1',19);menuHead('HAND RANKINGS')
hit(' ',2)
console.log('Help from title and mid-hand, all 50 cards, custom suits, kicker, low ace and odds resumption passed')
hit('L',7);hit('1',10);hit(' ',7);hit(' ',2)
hit('F',9)
const recap=device.screen.slice(),stats=device.saved.slice()
hit('H',19);hit('2',19);hit(' ',9)
assert.deepEqual(device.screen,recap)
assert.deepEqual(device.saved,stats)
hit('S',14);hit('4',37);hit('8',14);hit('N',8);hit('N',14)
assert.equal(device.saved[21],7)
hit('6',16);hit('1',16);hit('\r',15)
assert.equal(device.saved[4],40) // no change until the new match is confirmed
hit('\r',8);hit('N',14)
assert.equal(pendingWord(2),40)
hit('\r',9)
const progress=device.saved.slice()
const restored=new Spectrum(tape)
restored.saved.set(progress)
for(let n=0;n<60;n++)restored.frame()
assert.deepEqual(restored.saved,progress)
hit('S',14);hit('1',15);hit('\r',8);hit('Y',2)
assert.equal(device.saved[20],1)
assert.equal(device.readMemory(pot),51)
assert.deepEqual(device.saved.slice(22),progress.slice(22))
console.log('Resume, restart confirmation, cancellation, saved setup and record isolation passed')
console.log('Touch key groups, native letter and number editors, effects priority across tracks and mute/resume passed')
// A fully populated player record has five-digit figures beside the
// longest labels and a ten in each of the three miniature card strips.
const beforeRecord=device.saved.slice()
const profile=device.saved.subarray(22)
for(const [index,n] of [60000,34600,878,4889,1055,382,500,70,608,1,19998,12,550,270,15,92,98,31228,41333,32178,34].entries())
 profile.set([n&255,n>>8],7+2*index)
profile.set([8,7,26,25,21,49,43,17,35,51,33,34,6,47,13,18,38,35,12,4,8,9,10,11,1,3,4],50)
hit('L',7)
menuText(212,33,'60000')
hit('1',10)
menuText(89,12,'34600')
menuText(132,46,'BIGGEST POT WON')
menuText(220,46,'19998')
menuText(16,89,'BEST   FOUR OF A KIND')
menuText(106,120,'@92%')
menuText(106,152,'98%')
for(const [col,row] of [[6,13],[2,17],[9,21]])expectTile(device.screen,col,row,rankTiles[8])
assert.equal(device.screen[6144+5*32+26],71)
assert.equal(device.screen[6144+5*32+27],70)
device.saved.set(beforeRecord)
console.log('Full player records, five-digit columns, three miniature tens and neighbouring colours passed')
