// Check the pixels seen at vblank on the shipped tape. Capture a copy
// before the program starts writing to the other screen.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Spectrum} from './src/machine.js'
import {best} from './tools/kev.js'
import {stageRiverCall} from './tools/spectrum-test.mjs'
const s=JSON.parse(fs.readFileSync('tools/symbols.json'))
const tape=fs.readFileSync('dist/HeadsUpHoldEm128K.tap')
let m,frames
const read=a=>m.readMemory(a)
const put=(a,n)=>{m.writeMemory(a,n&255);m.writeMemory(a+1,n>>8)}
const write=(a,...bytes)=>bytes.forEach((v,i)=>m.writeMemory(a+i,v))
const panel=()=>read(0x5b13)
function run(n){while(n--)m.frame()}
function hit(key,mode){
 m.key(key,true);run(1);m.key(key,false);run(2)
 for(let i=0;i<800&&(panel()!==mode||read(0x5b02));i++)m.frame()
 assert.equal(panel(),mode,'after '+key)
}
function deal(who=0){
 m=new Spectrum(tape)
 run(40)
 m.saved[15]=0;m.saved[21]=who;m.saved[22+49]=who
 const io=m.writePort.bind(m)
 frames=[]
 m.writePort=(p,v)=>{
  const before=m.ula
  io(p,v)
  if(before===m.ula)return
  assert(m.tStateCount<14361)
  if(m.ula===5)frames.push(m.screen.slice())
  else assert.deepEqual(m.screen,m.banks[5].subarray(0,6912),'incomplete screen mirror')
 }
 hit(' ',2)
}
const raster=(x,y)=>((y&192)<<5)|((y&7)<<8)|((y&56)<<2)|x
function region(data,x,y,w,h){
 const pixels=[]
 for(let n=y*8;n<(y+h)*8;n++){
  const a=raster(x,n)
  pixels.push(...data.subarray(a,a+w))
 }
 for(let i=y;i<y+h;i++)pixels.push(...data.subarray(6144+32*i+x,6144+32*i+x+w))
 return pixels.join(',')
}
const face=(image,p)=>region(image,0,p?1:12,4,4)
// At the edge the two white columns either straddle a cell boundary
// (board) or occupy the two central bits of a small card.
function edge(image,x,y){
 const big=y===6,bytes=big?[0,1,128,0]:[0,24,0]
 for(let j=1;j<(big?39:31);j++)for(let i=0;i<bytes.length;i++)
  if(image[raster(x+i,8*y+j)]!==bytes[i])return false
 return true
}
function turnAt(x,y){
 const steps=frames.flatMap((image,j)=>edge(image,x,y)?[j]:[])
 assert.equal(steps.length,1,'edge count at '+[x,y])
 const i=steps[0],w=y===6?4:3
 const sequence=frames.slice(i-2,i+4).map(f=>region(f,x,y,w,w+1))
 assert.equal(new Set(sequence).size,6,'six different flip phases at '+[x,y])
 return i
}
for(let who=0;who<8;who++){
 deal(who)
 assert.equal(turnAt(12,12),turnAt(16,12))
 const hidden=region(m.screen,12,1,7,4)
 const start=m.saved.slice(),seed=m.banks[5].slice(0x1b06,0x1b0a)
 frames=[m.screen.slice()]
 run(880)
 for(let p=0;p<2;p++){
  const poses=frames.map(f=>face(f,p))
  assert.equal(new Set(poses).size,3,'neutral, blink and glance')
  for(let i=2;i<poses.length;i+=2)assert.equal(poses[i],poses[0])
 }
 assert.deepEqual(m.saved,start)
 assert.deepEqual(m.banks[5].slice(0x1b06,0x1b0a),seed,'portrait changed the deal generator')
 hit('F',9)
 for(const f of frames)assert.equal(region(f,12,1,7,4),hidden,'private card leaked on fold')
}
console.log('Eight portraits in both seats blink and glance, restore and keep folded cards private')

// The CPU always wears the same thinking expression for this character.
// Change the two hidden cards while preserving the public situation.
for(let who=0;who<8;who++){
 const seen=new Set()
 for(const cards of [[12,25],[0,18]]){
  deal(who)
  const neutral=face(m.screen,1),backs=region(m.screen,12,1,7,4)
  write(s.h,1,2,...cards)
  frames=[]
  m.key('C',true);run(1);m.key('C',false)
  for(let i=0;i<120&&!frames.some(f=>face(f,1)!==neutral);i++)run(1)
  const thinking=frames.find(f=>face(f,1)!==neutral)
  assert(thinking,'missing thinking expression for '+who)
  assert.equal(region(thinking,12,1,7,4),backs)
  seen.add(face(thinking,1))
 }
 assert.equal(seen.size,1)
}
console.log('All eight thinking expressions are independent of private cards')

// Arrange the last call preflop, on the turn and on the river. This
// also exercises the separate all-in and normal showdown paths.
for(const n of [0,4,5]){
 deal()
 const cards='As Ah Kc Kd Ks 7s 2d 9d Ac'.split(' ').map(([v,c])=>'23456789TJQKA'.indexOf(v)+13*'shcd'.indexOf(c))
 write(s.h,...cards.slice(0,4));write(s.board,...cards.slice(4,4+n))
 write(s.street,n);write(s.stage,n?n-2:0);write(s.visibleBoard,n);write(s.left,48-n)
 for(let j=n;j<5;j++)write(s.deck+47-j,cards[j+4])
 put(s.myscore,n?best(cards.slice(0,2).concat(cards.slice(4,4+n))):0)
 put(s.stack,10);put(s.stack+2,0);put(s.current,0);put(s.current+2,10)
 for(const a of [s.price,s.high,s.minimum,s.ceiling])put(a,10)
 put(s.pot,3990);write(s.acted,1)
 frames=[];hit('C',9)
 const reveal=turnAt(12,1)
 assert.equal(reveal,turnAt(16,1))
 let previous=reveal
 for(let i=n;i<5;i++){
  const when=turnAt(2+5*i,6)
  if(i===1||i===2)assert.equal(when,previous)
  else assert(when>previous)
  previous=when
 }
 assert.equal(read(s.winner),0)
 assert.equal(read(s.survived),1)
 if(n>=4)assert.equal(read(s.badBeat),1)
 const end=m.screen.slice()
 const reaction=frames.find(image=>image[6144+32*6+2]===112)
 assert(reaction)
 assert.notEqual(face(reaction,0),face(end,0))
 if(n>=4)assert.notEqual(face(reaction,1),face(end,1))
 frames=[];hit('H',19);hit(' ',9)
 assert(!frames.some(f=>edge(f,12,1)))
 assert.deepEqual(m.screen,end,'final screen changed on return from Help')
}
console.log('Card backs, both faces, edge-on frames, simultaneous flop, river, relief, bad beat and Help passed')

// Read the top border of each physical card, in deal order. A lit
// card has a bright cyan edge on gold instead of gold on white.
const borders=[396,400,44,48,194,199,204,209,214]
function lights(image){
 return borders.flatMap((at,i)=>image[6144+at+1]===117?[i]:[])
}
function win(cards,earlySpace=false){
 deal()
 stageRiverCall(m,s,cards.split(' ').map(([v,c])=>'23456789TJQKA'.indexOf(v)+13*'shcd'.indexOf(c)),[1800,1800])
 frames=[]
 if(earlySpace){
  const frame=m.frame.bind(m)
  m.frame=()=>{
   frame()
   if(frames.length&&lights(frames.at(-1)).length){
    m.frame=frame
    assert.equal(panel(),0,'input disabled during celebration')
    m.key(' ',true);run(1);m.key(' ',false)
   }
  }
 }
 hit('C',9)
 return frames.map(lights).filter(lit=>lit.length)
}
const quads=win('As Ah Kc Kd Ac 7s 2d 9d Ad')
assert.deepEqual(quads,[[0,1,4,8],[0,1,4,8]],'only the four aces light together twice')
assert.deepEqual(win('Ad 5c Qs Qh Ac 2c 3c 4c 9h'),[[4],[5],[6],[7],[1]],
 'the wheel glint starts on the suited ace, not the other ace')
assert.deepEqual(win('Ac 2d 9c 6d Tc Jc Qc Kc 3s',true),[[4],[5],[6],[7],[0]])
const royal=frames.filter(f=>lights(f).length)
for(const x of [3,27]){
 const crown=f=>region(f,x,20,2,1)
 assert(royal.every(f=>f[6144+20*32+x]===70&&f[6144+20*32+x+1]===70),'gold crowns flank the royal result')
 assert.equal(new Set(royal.map(crown)).size,1)
 assert(new Set(royal.map(f=>region(f,x-2,20,1,1))).size>=2,'sparkle changes during the sweep')
}
const paid=m.screen.slice()
for(const [key,mode] of [['H',19],['A',49],['G',39],['L',7]]){
 hit(key,mode)
 frames=[];hit(' ',9)
 assert.deepEqual(m.screen,paid)
 assert.equal(frames.length,1,'return without replay from '+key)
}
console.log('Four matching cards, five-high straight flush, crowned royal flush, early Space and menu returns passed')
