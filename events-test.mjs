// Exercise the shipped TAP using the keyboard and the original Z80 routines.
// Only the test harness can set up a specific deal or examine a symbol.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Spectrum} from './src/machine.js'
import {best} from './tools/kev.js'
import {gameTape,saveOffsets,awards,allEvents,comeback,winChipAndChair,presentation,checkTrophy,raster,controls} from './tools/spectrum-test.mjs'

const s=JSON.parse(fs.readFileSync('tools/symbols.json'))
const tape=fs.readFileSync(gameTape)
const cards=str=>str.split(' ').map(([a,b])=>'23456789TJQKA'.indexOf(a)+13*'shcd'.indexOf(b))
let m
const read=a=>m.readMemory(a)
const word=a=>read(a)+256*read(a+1)
const write=(a,...bytes)=>bytes.forEach((v,i)=>m.writeMemory(a+i,v))
const put=(a,n)=>write(a,n&255,n>>8)
const panel=()=>read(0x5b13)
function frames(n){while(n--)m.frame()}
function boot(saved){
 m=new Spectrum(tape)
 if(saved)m.saved.set(saved)
 // Compare the first ready picture on boot and on return, before the shine.
 controls(()=>m).until(1)
}
function press(key){
 m.key(key,true);frames(1);m.key(key,false);frames(2)
}
function hit(key,mode){
 press(key)
 for(let i=0;i<650&&(panel()!==mode||read(0x5b02));i++)m.frame()
 assert.equal(panel(),mode,'after '+JSON.stringify(key)+' at '+m.cpu.regs.pc.toString(16))
 assert.equal(read(0x5b02),0)
}
function call(name,a){
 const r=m.cpu.regs
 m.writePort(0x7ffd,25)
 r.halted=r.iff1=r.iff2=0;r.pc=s[name];r.a=a;r.sp=0xbff0
 m.cpu.pushWord(0x3fff)
 let n=0
 while(r.pc!==0x3fff){
  m.cpu.step()
  assert(++n<25000,name)
 }
 m.tStateCount=0
 return String.fromCharCode(r.a)
}
boot()
for(const [pot,price,high,min,max] of [
 [30,10,20,40,2000],[101,0,0,10,2000],[1200,150,200,350,600],
 [19996,2,2,4,4],[439,35,70,105,340],[15001,0,0,20,2100]
]){
 for(const [name,v] of Object.entries({pot,price,high,minimum:min,ceiling:max}))put(s[name],v)
 for(const [key,fraction] of [['1',1/3],['2',1/2],['3',3/4],['P',1]]){
  call('potPreset',key.charCodeAt(0))
  assert.equal(m.cpu.regs.de,Math.min(max,Math.max(min,high+Math.floor((pot+price)*fraction))))
 }
}
boot()
hit(' ',2)
hit('R',3);hit('1',3);hit('2',3);hit('3',3);hit(' ',2)
assert.equal(word(s.pot),30)
hit('R',3);hit('3',3);press('\r')
for(let i=0;i<100&&word(s.current)!==50;i++)m.frame()
assert.equal(word(s.current),50)
console.log('Bet presets, legal minimums, effective stacks, cancel and confirm passed')

// Probe the identical decision with all eight opponents and each skill.
// The sample and the cost of a call stay fixed when a portrait changes.
boot()
write(s.stage,1);write(s.actor,1);write(s.btn,0);write(s.raises,0)
put(s.pot,120);put(s.price,0);put(s.high,0);put(s.minimum,20);put(s.ceiling,2000)
for(let level=0;level<3;level++){
 write(s.lib+12,level)
 const rates=[]
 for(let face=0;face<8;face++){
  write(s.lib+saveOffsets.opponent,face)
  const totals=[]
  for(const power of [23,90]){
   write(0x5b06,29,111,180,229)
   write(s.rangeEq,power)
   let raises=0
   for(let i=0;i<100;i++){
    const move=level===2?call('styledPolicy',i):call('casual',power)
    assert(['C','R'].includes(move))
    if(move==='R'){
     raises++
     assert(word(s.desired)>=20&&word(s.desired)<=2000)
    }
   }
   totals.push(raises)
  }
  rates.push(totals)
 }
 console.log('Raises out of 100 at skill',level,'[weak, strong] in line-up order',rates)
 assert(rates[2][0]>rates[0][0])
 assert(rates[3][1]<rates[1][1])
 assert(rates[0][1]>rates[0][0])
 assert(rates[5][0]>rates[2][0]) // Spike applies even more pressure than Ruby
 assert(rates[4][1]<rates[6][1]) // Pearl checks more strong hands than Tess
 assert(rates[6][0]===0)
}
// Same river, same bet, same equity and the same random draw.
// Pearl will pay for a marginal call. Tess needs 34% to call 60 into 120.
write(s.stage,3);write(s.raises,1)
put(s.high,60);put(s.price,60);put(s.minimum,120)
function move(face,eq,roll=50){
 write(s.lib+saveOffsets.opponent,face);write(s.rangeEq,eq)
 return call('styledPolicy',roll)
}
assert.equal(move(4,30),'C')
assert.equal(move(6,33),'F')
assert.equal(move(6,34),'C')
assert.equal(move(5,18,12),'R')
assert.equal(word(s.desired),240)
put(s.ceiling,60)
for(let face=4;face<8;face++){
 assert.equal(move(face,20,0),'F')
 assert.equal(move(face,85,0),'C')
}
const enter='\r'
const cfg=s.eventCfg,award=id=>word(s.lib+saveOffsets.events+2*(id-1))
const order=[0,2,3,1]
const rules=[
 [2000,2000,10,10],[2000,2000,10,10],[100,3900,10,10,0,1],
 [1000,1000,10,1,2,1],[800,3200,10,10,3,2],[2000,2000,10,10,1,2],
 [9999,9999,25,20,2,2],[500,500,25,4]
]
function verify(id,round){
 const [you,them,sb,period,face,level]=rules[id-1]
 assert.equal(word(cfg),sb);assert.equal(word(cfg+2),sb*2)
 assert.equal(word(cfg+4),you);assert.equal(word(cfg+6),them)
 assert.equal(word(cfg+8),id===1&&round===3?5:period)
 assert.equal(read(cfg+10),level??(id===1?[0,1,2,2][round]:id===2?2:1))
 assert.equal(read(cfg+18),face??order[round])
}
// Put the human on the last call of a known hand. The actual keyboard,
// pot transfer, scoring, payout, records and event transitions run as usual.
function lastCall(holes,community,river){
 const h=cards(holes),board=cards(community),n=board.length
 const total=word(s.stack)+word(s.stack+2)+word(s.pot)
 assert.equal(new Set([...h,...board]).size,n+4)
 write(s.h,...h);write(s.board,...board)
 write(s.street,n);write(s.stage,n-2);write(s.visibleBoard,n);write(s.left,48-n)
 if(river)write(s.deck+47-n,...cards(river))
 put(s.myscore,best([...h.slice(0,2),...board]))
 put(s.stack,10);put(s.stack+2,0);put(s.current,0);put(s.current+2,10)
 for(const a of [s.price,s.high,s.minimum,s.ceiling])put(a,10)
 put(s.pot,total-10);write(s.acted,1)
}
function finishMatch(win){
 lastCall(win?'As Ah Kc Kd':'Kc Kd As Ah','2s 4h 6d 8c Td')
 hit('C',30)
 assert.equal(read(s.finished),1)
 assert.equal(read(s.winner),win?0:1)
 assert.equal(word(s.stack)+word(s.stack+2),word(cfg+4)+word(cfg+6))
}
boot()
const savedConfig=m.saved.slice(2,saveOffsets.record)
const titles=['CHAMPIONSHIP','EXPERT CUP','CHIP AND A CHAIR','SUDDEN DEATH',
 'THE COMEBACK','FLYING BLIND','HIGH ROLLER','CLEAN SWEEP']
hit('G',21)
for(let id=1;id<=8;id++){
 const play=id===6?26:33
 hit(String(id),22);verify(id,0);hit(' ',21)
 hit(String(id),22);hit(enter,play)
 if(id===6){hit('B',26);assert.equal(m.saved[15],1)}
 hit('S',23);hit('X',8);hit('N',23);hit(' ',play)
 const rounds=[1,2,8].includes(id)?4:1
 for(let j=0;j<rounds;j++){
  const final=j===rounds-1
  assert.equal(read(s.eventId),id);assert.equal(read(s.roundIndex),j)
  verify(id,j)
  if(id===3){
   winChipAndChair(m,s)
   assert(m.saved[awards.milestones]&comeback)
  }else finishMatch(true)
  assert.equal(award(id),+final)
  // The event counts on the last match only, including in a four-round run.
  assert.equal(m.saved[awards.events],(1<<(id-1+Number(final)))-1)
  assert.equal(!!(m.saved[awards.milestones]&allEvents),id===8&&final)
  assert(m.saved[awards.rivals]&(1<<read(cfg+18)))
  hit('A',49);hit(' ',30)
  hit('L',7);hit(' ',30)
  assert.equal(award(id),+final)
  const ceremony=presentation(m,()=>{
   if(final&&id===1){
    press(' ')
    // Press Space again while the last glint is still on screen.
    for(let i=0;i<130&&m.screen[6144+5*32+19]!==71;i++)m.frame()
    frames(12)
    assert.equal(panel(),0)
    assert.equal(m.screen[6144+5*32+19],71)
   }
   hit(' ',final?24:25)
  })
  if(final){
   checkTrophy(ceremony,titles[id-1],id===2?'UNDEFEATED EXPERT':rounds===4?'CHAMPION':'CHALLENGE COMPLETE')
   const gold=ceremony[0].screen.slice(6144).filter(a=>a===70)
   assert(gold.length>=40,'a large gold cup')
   const glints=ceremony.flatMap(({screen})=>{
    const rim=screen.slice(6144+5*32+12,6144+5*32+20)
    return Array.from(rim).flatMap((colour,x)=>colour===71?[x]:[])
   })
   assert.deepEqual([...new Set(glints)],[0,1,2,3,4,5,6,7],'glint crosses the rim')
   for(const x of [9,21]){
    const tail=raster(8*x,108)
    const shapes=ceremony.map(({screen})=>screen[tail]*256+screen[tail+1])
    assert(new Set(shapes).size>=3,'ribbon waves on side '+x)
   }
   for(const x of [2,28]){
    const pieces=ceremony.map(({screen})=>Array.from({length:14},(_,i)=>i)
     .filter(i=>screen[6144+32*(4+i)+x]&7))
    assert(pieces[0].length>0&&pieces.every((rows,i)=>!i||
     pieces[i-1].every(y=>rows.includes((y+1)%14))),'falling confetti')
   }
   const result=m.screen.slice()
   hit('G',39)
   assert.equal(presentation(m,()=>hit(' ',24)).length,0,'Graph must not repeat the ceremony')
   assert.deepEqual(m.screen,result)
   // Replay a victory, then retry a loss in the same event. Both should
   // start at round one without awarding another win or trophy.
   for(const action of ['Replay','Retry']){
    hit(enter,play)
    assert.equal(read(s.eventId),id,action+' '+titles[id-1])
    assert.equal(read(s.roundIndex),0)
    verify(id,0)
    assert.equal(award(id),1)
    finishMatch(false)
    assert.equal(presentation(m,()=>hit(' ',24)).length,0)
    assert.equal(award(id),1)
   }
   hit(' ',21)
  }else{
   assert.equal(ceremony.length,0,'intermediate round')
   if(j===0){hit('G',25);hit('X',8);hit('N',25)}
   hit(enter,play)
  }
 }
 assert.deepEqual(m.saved.slice(2,saveOffsets.record),savedConfig)
 assert.equal(award(id),1)
}
const saved=m.saved.slice()
boot(saved)
assert.deepEqual(m.saved,saved)
hit('S',5);hit('G',21);hit('1',22);hit(enter,33)
finishMatch(true);hit(' ',25);hit(enter,33);finishMatch(false)
assert.equal(presentation(m,()=>hit(' ',24)).length,0,'lost event')
assert.equal(award(1),1)
hit(enter,33);verify(1,0)
hit('S',23);hit('X',8);hit('Y',21)
hit('3',22);hit(enter,33);winChipAndChair(m,s)
assert.equal(award(3),2)
checkTrophy(presentation(m,()=>hit(' ',24)),titles[2],'CHALLENGE COMPLETE')
hit(' ',21);hit(' ',5);hit(enter,2)
hit('S',14);hit('G',21);hit('4',22);hit(enter,8);hit('N',21);hit(' ',14);hit(enter,2)
assert.equal(word(s.pot),30)
hit('S',14);hit('G',21);hit('4',22);hit(enter,8);hit('Y',33)
hit('F',31);press(' ')
for(let i=0;i<100&&word(s.hand)!==2;i++)m.frame()
assert.equal(word(s.blind),40)
console.log('Eight events, all rounds, defeat, retry, exit, doubling, repeat wins and reloading passed')

// Check every exposed river against the reference five-card scorer,
// including every single rank and suit painted on the ULA screen.
function exposed(holes,board,river,blind=false){
 const h=cards(holes),b=cards(board),deck=[]
 const results=[[],[],[]]
 for(let c=0;c<52;c++){
  if(h.includes(c)||b.includes(c))continue
  const you=best([...h.slice(0,2),...b,c]),them=best([...h.slice(2),...b,c])
  const value=you<them?1:you>them?0:2
  results[value].push(c)
  deck.push(c,value)
 }
 boot()
 if(blind){hit('G',21);hit('6',22);hit(enter,26);hit('B',26)}
 else hit(' ',2)
 lastCall(holes,board,river)
 press('C')
 let take,visible=0,seen=new Set()
 const win=results[1].length,lose=results[0].length
 const w=Math.round(win*28/44),l=Math.round(lose*28/44)
 const final=[...Array(w).fill(69),...Array(28-w-l).fill(70),...Array(l).fill(67)]
 for(let i=0;i<500&&panel()!==(blind?30:9);i++){
  m.frame()
  const bar=Array.from(m.screen.slice(6144+18*32+2,6144+18*32+30))
  if(!bar.every(v=>[69,70,67].includes(v)))continue
  assert(!blind)
  seen.add(bar.join(','))
  if(bar.join(',')!==final.join(','))continue
  if(!take){
   assert.equal(word(s.tries),44)
   assert.equal(word(s.successful),win);assert.equal(word(s.split),results[2].length)
   assert.deepEqual([...m.banks[5].slice(0x1b80,0x1b80+88)],deck)
   take=m.screen.slice()
  }
  visible++
 }
 assert.equal(panel(),blind?30:9)
 const c=cards(river)[0]
 assert.equal(read(s.winner),results[1].includes(c)?0:results[0].includes(c)?1:2)
 if(blind){assert.equal(visible,0);return}
 assert(visible>=90,'pause before the river')
 if(Math.abs(win-lose)>10||results[2].length>10)assert(seen.size>=4)
 const winning=win<=lose?results[1]:results[0]
 const shown=[]
 for(const row of [21,23])for(let x=0;x<32;x++)if(take[6144+32*row+x]>=120)shown.push([x,row])
 assert.equal(shown.length,winning.length*2)
 for(let j=0;j<shown.length;j++){
  const [x,y]=shown[j],card=winning[j>>1],suit=Math.floor(card/13)
  const tile=j%2?152+suit:189+card%13
  assert.equal(take[6144+y*32+x],120+m.saved[16+suit])
  for(let i=0;i<8;i++)assert.equal(take[4096+(y-16)*32+i*256+x],m.banks[6][0x1b00+tile*8+i])
 }
}
exposed('As Ah Kc Kd','Ks 7s 2s 9d','Ac')
exposed('5h 4s 6d 7d','5d Th 6s 4d','3s')
exposed('4h 9h Jc 4c','As 5h 6s 7h','3s')
exposed('6c Ts 5c 2h','Th 8h 7s 9s','6s')
exposed('2s 3h 3d 2c','3s Js Jd 7d','4s')
exposed('Js 3h Qd 6h','8s Kh Jd Jc','2s')
exposed('9s 7h 9h 4d','7s Ts Ks 4h','4c')
exposed('As Ah Kc Kd','Ks 7s 2s 9d','Ac',true)
console.log('Exposed turn, bar animation, exact winning cards, ties, long shots and hidden odds passed')

// Returning to the title must work without resetting the machine or
// replaying the tape. Use a profile with victories in every event.
boot(saved)
const original=m.screen.slice(),loaded=m.block
let resumePicture
function assertTitle(before){
 const pending=!!before[saveOffsets.game]
 assert.equal(panel(),pending?56:1)
 if(pending&&!resumePicture){
  resumePicture=m.screen.slice()
  assert.notDeepEqual(resumePicture,original)
 }
 const expected=pending?resumePicture:original
 assert.equal(m.block,loaded)
 assert.deepEqual(m.screen,expected)
 assert.deepEqual(m.banks[5].slice(0,6912),expected)
 assert.deepEqual(m.saved,before)
 for(const a of [s.playing,s.handDone,s.finished,s.locked,s.eventId,s.roundIndex,s.titlePending])
  assert.equal(read(a),0)
}
function returnToTitle(){
 const before=m.saved.slice()
 hit('T',8);hit('Y',before[saveOffsets.game]?56:1);assertTitle(before)
}
function decline(mode){
 const screen=m.screen.slice(),store=m.saved.slice()
 const fields=[s.eventId,s.roundIndex,s.handDone,s.finished,s.actor,s.btn,s.street,s.left]
 const state=()=>[...fields.map(read),word(s.hand),word(s.stack),word(s.stack+2),word(s.pot),
  ...Array.from({length:52},(_,i)=>read(s.deck+i)),...Array.from({length:4},(_,i)=>read(s.h+i))]
 const before=state()
 hit('T',8);hit(enter,8);hit('N',mode)
 assert.deepEqual(m.screen,screen)
 assert.deepEqual(m.saved,store)
 assert.deepEqual(state(),before)
}
hit('S',5);hit('5',5);decline(5);returnToTitle()
const titleSP=m.cpu.regs.sp
function newFreePlay(){
 if(panel()===1)hit(' ',2)
 else{hit(' ',57);hit('N',8);hit('Y',2)}
}
for(let i=0;i<5;i++){
 newFreePlay();assert.equal(word(s.hand),1)
 hit('S',14);decline(14);hit(enter,2)
 hit('S',14);hit('6',16);hit('1',16);hit(enter,15);decline(15);returnToTitle()
 assert.equal(m.cpu.regs.sp,titleSP)
}
newFreePlay();hit('F',9);hit('S',14);decline(14);hit(enter,9)
hit('S',14);returnToTitle()
hit('G',21);hit('1',22);hit(enter,8);hit('Y',33)
finishMatch(true);hit(' ',25);hit(enter,33)
assert.equal(read(s.roundIndex),1)
hit('S',23);decline(23);hit(' ',33);hit('S',23);returnToTitle()
hit('G',21);hit('6',22);hit(enter,8);hit('Y',26);hit('F',32)
hit('S',23);decline(23);hit(' ',32);hit('S',23);returnToTitle()
hit('G',21);hit(' ',5);returnToTitle()
newFreePlay();assert.equal(word(s.hand),1);assert.equal(word(s.pot),30)
console.log('Title restored from setup and event pause, preserving records, completed hands and cancelled matches')
