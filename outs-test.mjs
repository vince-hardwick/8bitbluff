import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Spectrum} from './src/machine.js'
import {faces,rankTiles} from './tools/tiles.js'
import {best,groups} from './tools/kev.js'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
const s=JSON.parse(readFileSync('tools/symbols.json'))
let m=new Spectrum(tape)
const read=a=>m.readMemory(a)
const write=(a,n)=>m.writeMemory(a,n)
const cards=str=>str.split(' ').map(([r,u])=>'23456789TJQKA'.indexOf(r)+13*'shcd'.indexOf(u))
const describe=hand=>hand.map(c=>'23456789TJQKA'[c%13]+'shcd'[Math.floor(c/13)]).join(' ')
const openWithOuts=13|64,eventOpenWithOuts=36|64
for(let i=0;i<60;i++)m.frame()

function setVisibleCards(deal){
 const visible=cards(deal)
 visible.forEach((c,i)=>write(i<2?s.h+i:s.board+i-2,c))
 write(s.street,visible.length-2)
 return visible
}

// Enter the same banked routine the Spectrum screen uses. Supply only
// the player's cards followed by the shared board, in deal order.
function identify(deal){
 setVisibleCards(deal)
 assert(s.identifyOuts,'Tape has no native outs analysis')
 m.writePort(0x7ffd,28)
 const r=m.cpu.regs
 r.halted=r.iff1=r.iff2=0
 r.pc=s.identifyOuts;r.sp=0xbff0
 m.cpu.pushWord(0x3fff)
 m.tStateCount=0
 for(let i=0;r.pc!==0x3fff;i++){
  assert(i<1000000,'Outs calculation did not finish')
  m.cpu.step()
 }
 assert.equal(m.page,4)
 return Array.from({length:r.a},(_,i)=>{
  const a=s.outCards+3*i
  return [read(a),read(a+1),read(a+2)]
 })
}
const combo=identify('6s 7s 8s 9s Kd')
assert.equal(new Set(combo.map(([c])=>c)).size,combo.length)
assert.equal(combo.length,29)
assert.deepEqual(combo.filter(([,type])=>type>=8).map(([c])=>c),cards('5s Ts'))
assert.equal(combo.filter(([,type])=>type===5).length,7)
assert.equal(combo.filter(([,type])=>type===4).length,6)
console.log('15 distinct straight or flush cards plus 14 pairs passed')

// Independent reference. Compare the ranks defining the made hand,
// ignoring every kicker on high cards, pairs, trips and quads.
const deck=Array.from({length:52},(_,c)=>c)
const category=v=>[1,10,166,322,1599,1609,2467,3325,6185].filter(limit=>v<=limit).length
function made(score){
 const k=category(score)
 return [k,...groups[score].slice(0,[0,1,2,1,1,5,2,1,1,1][k])]
}
function improvements(deal){
 const visible=cards(deal),now=best(visible),list=[]
 for(const c of deck){
  if(visible.includes(c))continue
  const score=best([...visible,c])
  if(score<now&&String(made(score))!==String(made(now)))list.push([c,category(score)])
 }
 return list
}
const cases=[
 'As 2h 3d 4c 5s','2s 3s 5s 7s 8s','Ah Ad 6d 6c 7h 8s',
 'As 3d 4h 4s 7d 7h','As Ah 5s 6s 8s','2s 7d 9c Th Jd Qh',
 'Ks Kh Qs Qd Qc 7s','As Ad 3s 3c 3h Ah','As Ks Qs Js Ts',
 '7s 8s 9s Ts Js','6s 7s 8s 9s Kd'
]
for(const deal of cases)assert.deepEqual(identify(deal).map(row=>row.slice(0,2)),improvements(deal),deal)
console.log('Same-category improvements, kicker exclusions and shared boards passed')

// Give the opposing player every legal pair, including pairs that
// would be impossible if we incorrectly removed the real CPU cards.
function riskReference(deal){
 const visible=cards(deal)
 return improvements(deal).map(([c,k])=>{
  const mine=best([...visible,c])
  const opponent=[...visible.slice(2),c,0,0]
  const available=deck.filter(d=>d!==c&&!visible.includes(d))
  let risk=0
  for(let i=0;i<available.length;i++)for(let j=0;j<i;j++){
   opponent[opponent.length-2]=available[i]
   opponent[opponent.length-1]=available[j]
   if(best(opponent)<mine)risk=1
  }
  return [c,k,risk]
 })
}
const checks=[...cases,'As Ks Qs Js 4d','Js Ts 9s 8s 6s','As Ks Ad Kc 2d 2c',
 '6s 6d 6h 2h 2s','Kd Qc As Ah Ad 2d','Ks Qh As Ah Ad 2d','Ac 2d Js Ts Qs Ks',
 'Ks Qs As Ah Kc 3d','4s 5s 2s 3s 7s','2d 2h Ah Th 9d 2c','As Ad Kh Ks Jd 7h',
 'Ac Ad Ah 2s 3s','Ad Kc 5h 6h 7h 8h','As 2s 3s 4s 9d','As Ah Kc Qd 2h']
let seed=131,comparisons=0,outs=0,worst=0
function pick(n){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return Math.floor(seed*n/4294967296)
}
for(let i=0;i<320;i++){
 const left=deck.slice(),hand=[]
 while(hand.length<5+i%2)hand.push(...left.splice(pick(left.length),1))
 checks.push(describe(hand))
}
for(const deal of checks){
 const list=identify(deal)
 worst=Math.max(worst,m.tStateCount)
 assert.deepEqual(list,riskReference(deal),deal)
 outs+=list.length
 comparisons+=list.length*(cards(deal).length===5?1035:990)
}
console.log('Exact draws and risk flags passed',{deals:checks.length,outs,comparisons,worstCycles:worst})

function hit(key,mode){
 const prompts=Array.isArray(mode)?mode:[mode]
 m.key(key,true);m.frame();m.key(key,false);m.frame()
 for(let i=2;i<350;i++){
  if(prompts.includes(read(0x5b13))&&!read(0x5b02))return i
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
function boot(){
 m=new Spectrum(tape)
 for(let i=0;i<65;i++)m.frame()
}
const suits=[
 [24,60,126,255,255,126,24,60],[0,102,255,255,126,60,24,0],
 [24,60,24,126,255,102,24,60],[24,24,60,126,126,60,24,24]
]
function card(x,y,c){
 const suit=Math.floor(c/13)
 for(const [offset,tile] of [rankTiles[c%13],suits[suit]].entries()){
  const col=x+offset
  assert.equal(m.screen[6144+32*y+col],120+read(0x5e10+suit))
  for(let i=0;i<8;i++)assert.equal(m.screen[raster(col*8,y*8+i)],tile[i],'Card '+c+' at '+col+','+y)
 }
}
const names=['','ONE PAIR','TWO PAIR','THREE OF A KIND','STRAIGHT','FLUSH','FULL HOUSE','FOUR OF A KIND','STRAIGHT FLUSH','ROYAL FLUSH']
function verifyList(visible,result){
 visible.forEach((c,i)=>card(i<2?5+3*i:17+3*(i-2),2,c))
 const rows=[]
 for(let type=9;type>0;type--)for(const risk of [0,1]){
  const group=result.filter(([,k,r])=>k===type&&risk===r)
  const onBoard=([c])=>type===1&&visible.slice(2).some(v=>v%13===c%13)
  const personal=group.filter(item=>!onBoard(item)),shared=group.filter(onBoard)
  while(personal.length)rows.push([names[type],risk,personal.splice(0,7)])
  while(shared.length)rows.push(['BOARD PAIR',risk,shared.splice(0,7)])
 }
 for(const [i,[type,risk,items]] of rows.entries()){
  if(i&&i%7===0)hit('2',41)
  const row=6+2*(i%7)
  label(8,8*row+1,type,1)
  label(8,8*row+9,risk?'CAN LOSE':'UNBEATEN',1)
  items.forEach(([c],j)=>card(10+3*j,row,c))
 }
 return rows.length
}
boot()
hit(' ',2)
hit('C',openWithOuts)
label(209,153,'O=OUTS',1)
assert.equal(m.screen[6144+19*32+26],112,'Inverted O key hint')
const flop=[read(s.h),read(s.h+1),read(s.board),read(s.board+1),read(s.board+2)]
const deal=describe(flop)
const result=riskReference(deal)
const opened=hit('O',40)
label(8,32,'TURN')
label(56,32,result.length+' OF 47 IMPROVE')
verifyList(flop,result)
hit(' ',openWithOuts)
console.log('Native flop screen and return passed, opening frames',opened)

function fixture(deal){
 const visible=setVisibleCards(deal)
 const value=best(visible)
 write(s.myscore,value&255);write(s.myscore+1,value>>8)
 return visible
}
const turn='Kc Tc Ac 9s Jc 8d'
const turnCards=fixture(turn)
hit('O',41)
label(8,32,'RIVER')
label(56,32,'31 OF 46 IMPROVE')
label(184,32,'PAGE 1/2')
const first=m.screen.slice()
assert.equal(verifyList(turnCards,riskReference(turn)),8)
label(184,32,'PAGE 2/2')
hit('1',41)
assert.deepEqual(m.screen,first)
hit(' ',openWithOuts)
console.log('All 31 turn improvements, including a royal flush, passed over two pages')
fixture('As Ks Qs Js Ts')
hit('O',40)
label(56,32,'0 OF 47 IMPROVE')
label(62,80,'NO OUTS ON THE NEXT CARD')
label(98,96,'ROYAL FLUSH')
label(43,169,'BOARD PAIRS COUNT. KICKERS ALONE DO NOT.',1)
console.log('Made royal flush shows a clear empty state')
boot()
hit('H',20);hit('3',20)
label(15,104,'B ODDS  O OUTS ON FLOP OR TURN')
console.log('Help lists Outs and the eligible streets')

// Follow a normal decision without replacing its cards or sample pool.
boot()
hit(' ',2);hit('O',2)
hit('R',3);hit('O',3);hit(' ',2)
hit('C',openWithOuts)
const word=a=>read(a)+256*read(a+1)
const bytes=(a,n)=>Array.from({length:n},(_,i)=>read(a+i))
const hand=()=>[...m.saved,...bytes(s.deck,52),...bytes(s.h,4),...bytes(s.board,5),
 word(s.price),word(s.pot),word(s.stack),word(s.stack+2)]
hit('B',13);hit('O',13);hit('B',openWithOuts)
for(let i=0;i<130&&word(s.tries)<32;i++)m.frame()
const before=hand(),samples=word(s.tries)
assert(samples>=32)
const mem=m.readMemory.bind(m)
m.readMemory=a=>{
 if(a===s.h+2||a===s.h+3||(a>=s.deck&&a<s.deck+52)||
    (a>=s.board+3&&a<s.board+5)||a===s.cpuscore||a===s.cpuscore+1)
  assert.fail('Outs read private or future cards at '+a.toString(16))
 return mem(a)
}
hit('O',40)
const paused=word(s.tries),page=m.screen.slice()
for(let i=0;i<60;i++)m.frame()
assert.equal(word(s.tries),paused)
assert(paused>=samples)
m.readMemory=mem
hit(' ',openWithOuts)
assert(word(s.tries)>=paused)
assert.deepEqual(hand(),before)
hit('O',40)
assert.deepEqual(m.screen,page)
hit(' ',openWithOuts)
hit('G',39);hit(' ',openWithOuts);hit('H',19);hit(' ',openWithOuts)
assert.deepEqual(hand(),before)
console.log('Hidden information, odds resumption, bet editor, graph, Help and profile passed')

boot()
hit(' ',2);hit('C',openWithOuts);hit('C',openWithOuts)
assert.equal(read(s.street),4)
hit('O',40)
label(8,32,'RIVER')
hit(' ',openWithOuts);hit('C',13)
assert.equal(read(s.street),5)
hit('O',13);hit('C',9);hit('O',9)
boot()
hit('G',21);hit('1',22);hit('\r',33);hit('C',eventOpenWithOuts)
hit('O',40);hit(' ',eventOpenWithOuts)
boot()
hit('G',21);hit('6',22);hit('\r',26)
// The deal mixes in keyboard timing. The opponent may check or bet.
// Either prompt must keep Flying Blind locked.
function blindPrompt(){
 const expected=word(s.price)?26:29
 assert.equal(read(0x5b13),expected)
 return expected
}
hit('C',[26,29])
if(!read(s.street))hit('C',[26,29])
assert.equal(read(s.street),3)
const send=m.writePort.bind(m)
m.writePort=(port,v)=>{
 if(!(port&0x8002))assert.notEqual(v&7,4,'Flying Blind accessed the Outs bank')
 send(port,v)
}
hit('O',blindPrompt());hit('B',blindPrompt());hit('C',[26,29])
assert.equal(read(s.street),4)
hit('O',blindPrompt())
console.log('Turn access, river and result lockout, Championship and Flying Blind passed')
