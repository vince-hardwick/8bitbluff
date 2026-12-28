// Exercise the shipped Z80 code. Compare all bitmap AND attribute bytes
// with independent reference tiles, including while a chip is in flight.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Spectrum} from './src/machine.js'
import {checkTrim,controls,screenHash,playerFields,saveOffsets} from './tools/spectrum-test.mjs'
import {best} from './tools/kev.js'
const m=new Spectrum(fs.readFileSync('dist/8BitBluff.tap'))
const s=JSON.parse(fs.readFileSync('tools/symbols.json'))
const r=m.cpu.regs
function run(n){while(n--)m.frame()}
run(60)
m.key(' ',true);run(2);m.key(' ',false);run(155)
assert.equal(m.readMemory(0x5b13),2)
const screen=m.banks[5].subarray(0,6912),gfx=m.banks[6]
const set=(a,b)=>m.writeMemory(a,b)
const word=(a,b)=>{set(a,b&255);set(a+1,b>>8)}
function call(name,a=0,hl=0,de=0){
 r.sp=0xbff0;r.pc=s[name];r.iff1=r.iff2=1;r.halted=0
 r.a=a;r.hl=hl;r.de=de
 m.cpu.pushWord(0x3fff)
 for(let i=0;r.pc!==0x3fff;i++){
  if(i>1500000)assert.fail('Timeout in '+name)
  if(r.halted)m.cpu.maskableInterrupt()
  m.cpu.step()
 }
 m.tStateCount=0
 assert.equal(m.page,6)
 return r.a
}
// Independent RGB references from the approved header previews.
checkTrim(screen)
for(const [hand,small,big,hash] of [
 [1,10,20,'a03f874c9c336e1ce2615af95048f6631038a6feffd3ef802eec9fa0474bbf79'],
 [123,10,20,'4e3340d253d2fe8b8cc17449d475c50c1c57bb85ea7121a817215aa8ede31515'],
 [65535,20000,20000,'677dbdea1cb8da85a63c93068e7e2d8ce436680df57d4fd553c9ed677d5c3958']
]){
 word(s.hand,hand);word(s.small,small);word(s.blind,big);call('draw')
 assert.equal(screenHash(screen,256,8),hash)
}
const printed=controls(()=>({screen}))
for(const hand of [9,10,99,100,999,1000,9999,10000,1]){
 word(s.hand,hand);word(s.small,10);word(s.blind,20);call('draw')
 const marker=166-6*String(hand).length
 const column=x=>Array.from({length:8},(_,y)=>screen[y*256+(x>>3)]>>(7-x%8)&1).join('')
 for(let x=128;x<marker;x++)assert.equal(column(x),'00000000')
 printed.label(marker,0,'#')
 printed.label(marker+8,0,hand)
}
function tile(bytes,x,y,data){
 const attr=6144+y*32+x,offset=(y&24)*256+(y&7)*32+x
 const addresses=[attr,...Array.from({length:8},(_,i)=>offset+256*i)]
 if(data)addresses.forEach((a,i)=>bytes[a]=data[i])
 return addresses.map(a=>bytes[a])
}
function art(start){return gfx.subarray(start-0xc000,start-0xc000+9)}
// Compare the final screen with the source sheet independently of the
// sprite addresses, including neutral borders and all colour attributes.
const faces=new Set()
for(let id=0;id<8;id++){
 const sheet=fs.readFileSync(id<4?'art/portraits.scr':'art/opponents.scr')
 set(0x5e00+saveOffsets.opponent,id)
 set(0x5e00+playerFields.portrait,id)
 for(const [done,folded,winner] of [[0,255,1],[1,255,2],[1,255,0],[1,255,1],[1,1,0],[1,0,1]]){
  set(s.handDone,done);set(s.folded,folded);set(s.winner,winner)
  call('draw')
  for(let seat=0;seat<2;seat++){
   const column=!done||winner===2?0:winner===seat?1:2
   const pixels=[]
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const bytes=tile(screen,i,(seat?1:12)+j)
    const expected=tile(sheet,8+column*8+i,4+(id%4)*5+j)
    assert.deepEqual(bytes,expected,`Face ${id}, column ${column}, seat ${seat}, cell (${i},${j})`)
    const neutral=tile(sheet,8+i,4+(id%4)*5+j)
    assert.equal(bytes[0],neutral[0])
    if(i===0||i===3||j===0||j===3)assert.deepEqual(bytes,neutral)
    pixels.push(...bytes)
   }
   faces.add(pixels.join(','))
  }
 }
}
assert.equal(faces.size,24)
console.log('All 24 portraits in both seats, neutral split, folds and showdowns passed')
for(const dealer of [1,0]){
 set(s.btn,dealer)
 call('draw')
 for(const seat of [0,1]){
  for(let i=0;i<4;i++){
   const bytes=tile(screen,9+(i%2),(seat?2:13)+(i>>1))
   if(dealer===seat)assert.deepEqual(bytes,[...art(0xffdc+i*9)])
   else assert(bytes.slice(1).every(b=>b===0))
  }
 }
}

for(const [hero,cpu] of [[2,2],[500,1500],[9999,17],[2000,2000],[9999,9999]]){
 word(0x5e06,hero);word(0x5e08,cpu)
 const total=hero+cpu
 for(let v=0;v<=total;v++){
  const expected=v?Math.max(1,Math.round(32*v/total)):0
  assert.equal(call('units',0,v),expected)
 }
}
word(0x5e06,2000);word(0x5e08,2000)
set(s.handDone,0);set(s.folded,255)
function assertRack(bottom,units){
 const first=units<=3?units:Math.min(16,(units+3)>>1)
 const columns=units<=3?[[28,first]]:[[27,first],[29,units-first]]
 const expected=new Map()
 for(const [x,n] of columns){
  for(let i=0;i<n;i+=4){
   const offset=(235+2*Math.min(5,n-i))*8
   for(let j=0;j<2;j++)expected.set((bottom-i/4)*32+x+j,gfx.subarray(0x1b00+offset+j*8,0x1b00+offset+j*8+8))
  }
 }
 for(let x=27;x<31;x++)for(let y=bottom-3;y<=bottom;y++){
  const bytes=expected.get(32*y+x)||new Uint8Array(8)
  assert.deepEqual(tile(screen,x,y).slice(1),[...bytes])
 }
}
for(let n=0;n<=32;n++){
 for(const [a,b,c] of [[n,32-n,0],[0,32-n,n]]){
  word(s.stack,125*a);word(s.stack+2,125*b);word(s.pot,125*c)
  call('draw')
  assertRack(15,a);assertRack(4,b);assertRack(10,c)
 }
}
// A growing pot must look exactly like a fresh redraw, especially
// when the single centred chip gives way to two columns.
word(s.pot,0);call('draw')
for(let n=1;n<=32;n++){
 call('poolDisplay',0,n*125)
 assertRack(10,n)
}
console.log('All rack heights, every chip value at five stack settings and incremental deposits passed')

word(s.stack,1600);word(s.stack+2,1600);word(s.pot,800)
call('draw')
const clean=screen.slice(),out=m.writePort.bind(m)
for(const player of [0,1])for(const amount of [10,620]){
 let frame=0
 m.writePort=(port,value)=>{
  const old=m.ula
  out(port,value)
  if(old===5||m.ula!==5)return
  const expected=clean.slice(),x=frame===2||frame===3?29:28,y=player?3+frame:15-frame
  for(let j=0;j<2;j++)tile(expected,x+j,y,art((amount===10?0xe684:0xe696)+9*j))
  assert.deepEqual(screen,expected,'Moving counter left a trail or changed neighbouring colours')
  frame++
 }
 call('deposit',player,0,amount)
 assert.equal(frame,7)
 assert.deepEqual(screen,clean)
}
m.writePort=out
console.log('Both chip sprites, both flight paths and exact frame restoration passed')

// Exercise the real settlement, including a fold with an uncalled raise,
// short and all-in chops, and both directions of a match-winning payout.
const read16=a=>m.readMemory(a)+256*m.readMemory(a+1)
const rack=v=>v?Math.max(1,Math.round(32*v/4000)):0
set(0x5e00+saveOffsets.opponent,0);set(0x5e00+playerFields.portrait,1)
for(const [winner,stake,fold] of [[0,300,false],[1,300,false],[2,300,false],
  [0,2000,false],[1,2000,false],[2,2000,false],[2,10,false],[0,10,true],[1,10,true]]){
 const board=winner===2?[8,9,10,11,12]:[0,14,31,46,9]
 const holes=winner===2?[13,14,15,16]:winner?[11,24,12,25]:[12,25,11,24]
 board.forEach((card,i)=>set(s.board+i,card))
 holes.forEach((card,i)=>set(s.h+i,card))
 word(s.myscore,fold?0:best([...holes.slice(0,2),...board]))
 set(s.folded,fold?1-winner:255);set(s.street,fold?0:5);set(s.stage,fold?0:3)
 set(s.visibleBoard,fold?0:5);set(s.locked,+(stake===2000));set(s.allAt,4)
 set(s.handDone,0);set(s.finished,0)
 const refund=fold?600:0,share=winner===2?stake:2*stake
 for(let p=0;p<2;p++){
  const bet=stake+(p===winner?refund:0)
  word(s.stack+p*2,2000-bet);word(s.current+p*2,bet)
 }
 word(s.pot,2*stake+refund)
 call('settle')
 assert.equal(m.readMemory(s.winner),winner)
 assert.equal(read16(s.lastPot),2*stake);assert.equal(read16(s.pot),0)
 assert.equal(read16(s.prize),share)
 const balances=[0,1].map(p=>2000-stake+(winner===2||p===winner?share:0))
 const checkLedger=()=>assert.deepEqual([read16(s.stack),read16(s.stack+2)],balances)
 checkLedger()
 call('draw')
 assertRack(15,rack(2000-stake));assertRack(4,rack(2000-stake));assertRack(10,rack(2*stake))
 const before=screen.slice(),frames=[]
 m.writePort=(port,value)=>{
  const old=m.ula
  out(port,value)
  if(old===7&&m.ula===5)frames.push(screen.slice())
 }
 call('payout')
 m.writePort=out
 assert.equal(frames.length,8)
 assert.deepEqual(frames[0],before)
 const empty=before.slice()
 for(let y=7;y<=10;y++)for(let x=27;x<31;x++)tile(empty,x,y,new Uint8Array(9))
 for(let i=0;i<7;i++){
  const expected=empty.slice()
  for(const p of [0,1])if(winner===2||winner===p){
   const x=winner===2?(p?27:29):(i===2||i===3?29:28)
   for(let j=0;j<2;j++)tile(expected,x+j,p?9-i:9+i,art((rack(share)>1?0xe696:0xe684)+9*j))
  }
  const diff=frames[i+1].findIndex((v,j)=>expected[j]!==v)
  assert.equal(diff,-1,`Payout ${winner}, stake ${stake}, frame ${i}, screen offset ${diff}`)
 }
 checkLedger()
 assert.equal(read16(s.prize),0)
 assertRack(15,rack(balances[0]));assertRack(4,rack(balances[1]));assertRack(10,0)
 const after=screen.slice()
 call('draw')
 assert.equal(after.findIndex((v,i)=>v!==screen[i]),-1,'Payout must match a fresh result screen')
}
console.log('All 63 payout frames, simultaneous splits, all-ins, fold refunds and final balances passed')
