import {playerFields,saveOffsets} from './tools/spectrum-test.mjs'
// Native regression tests. No strategy or reference model is bundled
// into the web host. Drive the same code and bank switching as the TAP.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {Spectrum,FRAME} from './src/machine.js'
const tape=fs.readFileSync('dist/HeadsUpHoldEm128K.tap')
const s=JSON.parse(fs.readFileSync('tools/symbols.json'))
const m=new Spectrum(tape),r=m.cpu.regs
for(let i=0;i<65;i++)m.frame()
const read=a=>m.readMemory(a)
const write=(a,...bytes)=>bytes.forEach((v,i)=>m.writeMemory(a+i,v))
const put=(a,v)=>write(a,v&255,v>>>8)
const word=a=>read(a)+256*read(a+1)
const set=(name,v)=>write(s[name],v)
const get=name=>read(s[name])
const cards=str=>str?str.split(' ').map(([a,b])=>'23456789TJQKA'.indexOf(a)+13*'shcd'.indexOf(b)):[]
const bank1=()=>m.writePort(0x7ffd,25)
const perf=[]
function call(name,a=0,l=0){
 if(name!=='strategy')bank1()
 r.iff1=r.iff2=r.halted=0;r.sp=0xbff0;r.a=a;r.l=l;r.pc=s[name]
 m.cpu.pushWord(0x3fff)
 let frames=0,steps=0
 m.tStateCount=0
 while(r.pc!==0x3fff){
  m.cpu.step()
  if(++steps>=1000000||r.sp<0xbe00)throw Error('Stack or instruction limit in '+name)
  if(m.tStateCount>=FRAME){m.tStateCount-=FRAME;frames++}
 }
 if(name==='strategy')perf.push((frames+m.tStateCount/FRAME)*20)
 m.tStateCount=0
 return r.a
}
const char=n=>String.fromCharCode(n)
const start=m.saved.slice()
const reads=0x5e00+saveOffsets.reads
assert.equal(word(0x5e00+saveOffsets.end),0xa136)
function setup(holes,board='',line=[],history=[]){
 m.saved.set(start);write(0x5e0c,2);put(s.me,0x5e00+saveOffsets.record)
 call('resetLine')
 const boardCards=cards(board)
 const all=[...cards(holes),...boardCards]
 assert.equal(all.length,new Set(all).size)
 write(s.h+2,...cards(holes));write(s.board,...boardCards)
 set('street',boardCards.length);set('stage',boardCards.length?boardCards.length-2:0)
 write(s.lineTaken,...line);write(s.history,...history)
 set('actor',1);set('btn',0)
 put(s.blind,20)
 bet(120,0,2000)
}
function bet(pot,price,ceiling,high=price,raises=price?1:0){
 put(s.pot,pot);put(s.price,price);put(s.high,high)
 put(s.minimum,Math.min(ceiling,high+Math.max(price,20)))
 put(s.ceiling,ceiling);set('raises',raises)
}
const base=m.readMemory.bind(m)
function decision(seed=1470365){
 write(0x5b06,seed&255,seed>>>8&255,seed>>>16&255,seed>>>24)
 const known=get('street')
 m.readMemory=a=>{
  if((a>=s.deck&&a<s.deck+52)||(a>=s.h&&a<s.h+2)||
     (a>=s.board+known&&a<s.board+5)||(a>=s.myscore&&a<s.myscore+2))
    assert.fail('Hidden information read at '+a.toString(16)+' PC '+r.pc.toString(16))
  return base(a)
 }
 const action=char(call('strategy'))
 m.readMemory=base
 assert.equal(m.page,6)
 assert.equal(word(s.tries),known?192:0)
 if(!known)assert(perf.at(-1)<20,'Starting lookup and decision should fit in one frame')
 const eq=get('rangeEq')
 if(action==='R')assert(word(s.desired)>=word(s.minimum)&&word(s.desired)<=word(s.ceiling))
 if(action==='F')assert(word(s.price)>0)
 if(!known)return {action,eq,amount:action==='R'?word(s.desired):0,intent:get('intent')}
 const raw=Math.round((word(s.successful)*100+word(s.split)*50)/192)
 assert(eq<=100&&word(s.mass)>0)
 assert.equal(eq,Math.round(word(s.points)*50/word(s.mass)))
 const dead=[...m.banks[2].slice(s.h+2-32768,s.h+4-32768),...m.banks[2].slice(s.board-32768,s.board+known-32768)]
 const pairs=new Set()
 for(let j=0;j<192;j++){
  const addr=0x5b80+3*j,a=read(addr),b=read(addr+1)
  pairs.add(Math.min(a,b)*52+Math.max(a,b))
  assert(a<52&&b<52&&a!==b&&!dead.includes(a)&&!dead.includes(b))
 }
 assert.equal(pairs.size,192)
 return {action,eq,raw,amount:action==='R'?word(s.desired):0,intent:get('intent')}
}
function weight(str){
 const [a,b]=cards(str)
 return call('likelihood',a,b)
}
function policy(eq,roll){
 set('rangeEq',eq)
 return [char(call('policy',roll)),get('intent')]
}
setup('8h 8d')
bet(30,10,2000,20,0)
const prior=decision()
assert.equal(prior.eq,69) // 88 against a random hand
assert.equal(weight('As Ac'),weight('7s 2c'))
set('lineTaken',6)
bet(250,120,2000,180,2)
const reraised=decision()
console.log('88 without evidence / facing re-raise',prior,reraised)
assert.equal(decision(194733).eq,reraised.eq)
assert(reraised.eq<prior.eq-6)
assert(weight('As Ac')>weight('Ks 9h')&&weight('Ks 9h')>weight('7s 2c'))
const rerun=decision()
write(s.h,12,19);write(s.board,38,32,35,48,22);put(s.myscore,1)
assert.deepEqual(decision(),rerun)

put(0x5e00+playerFields.played,100);put(0x5e00+playerFields.raised,8)
const tight=decision()
put(0x5e00+playerFields.raised,60)
const loose=decision()
console.log('Tight vs frequent preflop raiser',tight.eq,loose.eq)
assert(tight.eq<loose.eq)
setup('Kh Js','Kd 7c 2h 8s 3d',[2,1,1,1])
const passive=decision()
write(s.lineTaken,4,5,5,6)
bet(1750,700,1300,900,2)
const aggressive=decision()
console.log('Top pair vs passive / aggressive',passive,aggressive)
assert.equal(passive.raw,aggressive.raw)
assert(passive.eq>aggressive.eq+12)
assert(weight('7h 7s')>weight('Qd 9s'))
write(reads,20,14,18,4,9,8,7,4)
const bluffy=decision()
assert(bluffy.eq>aggressive.eq)
assert.equal(aggressive.action,"F")
assert.equal(bluffy.action,"C")
console.log('Known aggressive opponent',bluffy)


// A later board card must not retroactively improve an earlier bet.
// Keep the final hand at zero evidence so only the flop contributes.
setup('Ac Qh','2s 7s Jd',[0,5])
decision()
const live=weight('Ks 9s'),offsuit=weight('Kh 9s')
assert(live>offsuit)
write(s.board+3,...cards('3s 5d'));set('stage',3);set('street',5)
decision()
assert.equal(weight('Ks 9s'),live)
assert.equal(weight('Kh 9s'),offsuit)
write(s.lineTaken,0,0,0,5);decision()
assert(weight('Ks 9s')>live)
setup('8s 9s','6s 7h Ks')
decision()
assert.equal(get('drawOuts'),15)
assert.deepEqual(policy(43,10),['R',4]) // semi-bluff
setup('As Qd','Ks 9s 6s 2h 3d',[0,0,0,1])
set('btn',1);decision()
assert.equal(get('nutBlock'),1)
assert.equal(get('drawOuts'),0)
assert.deepEqual(policy(20,19),['R',5])
write(s.h+2,...cards('Ah Qd'));decision()
assert.equal(get('nutBlock'),0)
assert.deepEqual(policy(20,19),['C',0])
setup('5c 3h','As 2s Kc')
decision()
assert.equal(get('drawOuts'),4) // ace-low gutshot
setup('7h 7d','Ks 7c 2d')
decision()
assert.equal(get('wetBoard'),0)
assert.deepEqual(policy(89,12),['C',1])
call('observe',67)
set('actor',0);put(s.desired,90);call('observe',82)
assert.equal(read(s.lineTaken+1),5)
assert.equal(read(s.history+1)&16,16)
set('actor',1);bet(210,90,2000)
assert.deepEqual(policy(83,93),['R',8]) // spring the trap
assert.equal(word(s.desired),315)
assert.deepEqual(policy(90,8),['R',8])
setup('7h 7d','Ks 7c 2d',[0,5])
decision();bet(200,80,2000)
assert.deepEqual(policy(91,10),['C',3]) // slow play
setup('Qs 9h','Kd 7s 2c',[],[1])
decision()
assert.deepEqual(policy(31,33),['R',2])
assert.equal(word(s.desired),40)
call('observe',82);set('stage',2);set('street',4)
write(s.board+3,...cards('Ac'));decision()
assert.equal(get('scareCard'),1)
assert.deepEqual(policy(22,22),['R',2]) // second barrel
write(s.board+3,...cards('3h'));decision()
assert.deepEqual(policy(22,22),['C',0])
setup('Kh Qh','Kd Td 9h')
decision()
assert.equal(get('wetBoard'),2)
assert.deepEqual(policy(70,18),['R',6])
assert.equal(word(s.desired),90)
bet(300,0,160)
assert.deepEqual(policy(72,20),['R',7])
assert.equal(word(s.desired),160)
bet(700,300,300)
assert.deepEqual(policy(29,0),['F',0])
assert.deepEqual(policy(31,0),['C',0])
setup('8h 8d')
set('btn',1);bet(30,10,180,20,0);decision()
assert.deepEqual(policy(56,40),['R',7])
assert.equal(word(s.desired),180)
console.log('Flop evidence, flush blockers, straight and combo draws, semi-bluffs, traps, slow play, barrels, value sizing and short stacks passed')

// An in-position check behind does not give the human another turn.
setup('Ah 9s','Jh 7s 2d',[0,1])
call('observe',67)
assert.equal(read(s.history+1)&2,0)
call('learn')
assert.equal(read(reads+4),0)
// An out-of-position check can invite a stab, and the read belongs
// only to this player. A fold to the CPU must count exactly once.
setup('Ah 9s','Jh 7s 2d')
call('observe',67)
set('actor',0);put(s.desired,60);call('observe',82)
call('learn')
assert.deepEqual([read(reads+4),read(reads+5)],[1,1])
setup('Ah 9s','Jh 7s 2d')
call('observe',82);set('actor',0);bet(160,60,2000)
call('observe',70);set('folded',0);call('learn')
assert.deepEqual([read(reads+2),read(reads+3)],[1,1])

// Completed hands only. No showdown means no knowledge of bluff cards.
setup('Js 7s','As 6h 2c 5d 9h')
set('actor',0);set('folded',1);put(s.myscore,7300)
call('observe',67);assert.equal(read(s.lineTaken+3),1)
put(s.desired,200);bet(160,60,2000);call('observe',82)
assert.equal(read(s.lineTaken+3),6)
call('learn')
assert.equal(read(reads+6),0)
set('folded',255);call('learn')
assert.equal(read(reads+6),1);assert.equal(read(reads+7),1)
write(reads+2,160,60)
write(s.history,0,0,0,4|8)
call('learn')
assert.equal(read(reads+2),81);assert.equal(read(reads+3),31)
assert(m.saved.slice(saveOffsets.events,saveOffsets.timer).every(n=>n===0))
const reboot=new Spectrum(tape)
reboot.saved.set(m.saved)
for(let i=0;i<60;i++)reboot.frame()
assert.deepEqual(reboot.saved,m.saved)
call('resetLine')
for(const key of ['lineTaken','history','plan'])for(let i=0;i<4;i++)assert.equal(read(s[key]+i),0)
console.log('Per-seat tendency ageing, showdown privacy, reboot and betting history reset passed')
// Exercise each new rival on a real sampled decision, with the hidden
// card guard enabled. Ivy responds to the same check in two ways.
for(let face=4;face<8;face++){
 setup('3c 2d','Ah Kd Qs 9h 7s',[2,1,1,1])
 set('btn',1);write(s.lib+saveOffsets.opponent,face)
 write(reads+2,20,16)
 const first=decision()
 write(reads+2,20,1)
 const second=decision()
 assert.equal(first.raw,second.raw)
 if(face===7){
  set('rangeEq',16)
  assert.equal(char(call('styledPolicy',44)),'C')
  write(reads+2,20,16)
  decision()
  set('rangeEq',16)
  assert.equal(char(call('styledPolicy',44)),'R')
  assert.equal(word(s.desired),60)
 }
}
console.log('New players respect hidden cards. Ivy responds to observed folds and calls.')
// Numericana, A down to 2, suited above the diagonal. Hash of the
// 169 rounded equities (win + half tie) as unsigned bytes.
setup('Ah As')
const equities=[]
for(let i=12;i>=0;i--)for(let j=12;j>=0;j--){
 let expected
 for(let a=i;a<52;a+=13)for(let b=j;b<52;b+=13){
  if(a===b||(i>j)!==(Math.floor(a/13)===Math.floor(b/13)))continue
  for(const pair of i===j?[[a,b]]:[[a,b],[b,a]]){
   write(s.h+2,...pair)
   const {eq}=decision()
   expected??=eq
   assert.equal(eq,expected,'Suit or card order changed equity for '+pair)
  }
 }
 assert(Number.isInteger(expected))
 equities.push(expected)
}
assert.equal(createHash('sha256').update(Buffer.from(equities)).digest('hex'),
 'b0fc50969746304111b5083b9b54366373c2b4038328dad52d4818a97b9addde')
console.log('All 169 native opening equities match the reference across suits and card order')
for(let level=0;level<3;level++)for(let face=0;face<8;face++){
 setup('Ks As')
 write(s.lib+12,level);write(s.lib+saveOffsets.opponent,face)
 bet(30,10,2000,20,0)
 const first=decision()
 write(s.h,3,4)
 assert.deepEqual(decision(),first)
 assert(['C','R','F'].includes(first.action))
}
console.log('Opening decisions protect hidden cards for all 24 opponent and skill combinations')
console.log('Decision time without interrupts (ms)',Math.round(Math.min(...perf)),Math.round(Math.max(...perf)))
assert(Math.max(...perf)<2000)

// Optional independent cross-check against Montenegro's matchup matrix.
// The matrix is in hundredths of a percent. Count the physical opponent
// combinations still possible before applying the Z80's betting weights.
if(process.argv[2]){
 const {hands,win,tie}=JSON.parse(fs.readFileSync(process.argv[2]))
 const labels='23456789TJQKA'
 function label(a,b){
  const hi=Math.max(a%13,b%13),lo=Math.min(a%13,b%13)
  return labels[hi]+labels[lo]+(hi===lo?'':Math.floor(a/13)===Math.floor(b/13)?'s':'o')
 }
 const byName=new Map()
 for(let a=0;a<52;a++)for(let b=0;b<a;b++){
  const code=label(a,b)
  if(!byName.has(code))byName.set(code,[])
  byName.get(code).push([a,b])
 }
 const all=hands.map(name=>byName.get(name))
 let maxError=0,n=0,sum=0
 assert.equal(hands.length,169)
 for(let line=0;line<7;line++)for(const freq of (line<2?[40]:[10,40,80])){
  setup('Ah As','',[line])
  put(0x5e00+playerFields.played,100);put(0x5e00+playerFields.raised,freq);put(0x5e00+playerFields.entered,freq)
  decision()
  const weights=all.map(([[a,b]])=>call('likelihood',a,b))
  for(let i=0;i<169;i++){
   const [a,b]=all[i][0]
   write(s.h+2,a,b)
   const {eq}=decision()
   let sumW=0,ev=0
   for(let j=0;j<169;j++){
    const combos=all[j].filter(([x,y])=>x!==a&&y!==a&&x!==b&&y!==b).length
    const w=weights[j]*combos
    ev+=w*(win[i*169+j]+tie[i*169+j]/2)/100
    sumW+=w
   }
   const error=Math.abs(eq-ev/sumW)
   maxError=Math.max(error,maxError);n++;sum+=error
   // The tape rounds to a whole percent. Reference wins and half
   // splits can add up to another 0.0075 percentage points of error.
   assert(error<=0.50751,hands[i]+' '+eq+' '+ev/sumW+' '+line+' '+freq)
  }
 }
 console.log('Independent range check',n,'cases, maximum error',maxError,'mean',sum/n)
}
