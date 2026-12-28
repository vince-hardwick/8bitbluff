import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {controls,replayDeal,stageMatchPoint,stageRiverCall,parseCards,awards,comeback} from './tools/spectrum-test.mjs'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
let m=new Spectrum(tape)
const {hit,until,label}=controls(()=>m)
const resumeTitle=56,summary=57
function reboot(){
 const record=m.saved.slice()
 m=new Spectrum(tape)
 m.saved.set(record)
 until(resumeTitle)
 assert.deepEqual(m.saved,record)
}
until(1)
hit(' ',2)
reboot()
hit(' ',summary)
label(24,48,'REX')
label(24,88,2000);label(152,88,2000)
label(24,120,'10/20')
hit(' ',resumeTitle)
console.log('Before the first payout, Resume offers the opening stacks and blinds')

hit(' ',summary);hit('\r',2)
hit('F',9)
const afterFold=m.saved.slice()
hit('S',14);hit('T',8);hit('Y',resumeTitle)
hit(' ',summary);label(24,88,1990);label(152,88,2010);label(152,120,2)
assert.deepEqual(m.saved,afterFold)
reboot()
hit(' ',summary)
replayDeal(m,[1,2,3,4])
hit('\r',[2,11,12,13])
hit('G',39)
label(8,24,1);label(80,24,1);label(208,24,20)
label(72,152,1990);label(136,152,2010)
hit('5',39);label(8,152,1)
assert.deepEqual(m.saved,afterFold)
console.log('A paid fold keeps the match totals and starts the graph at the paid balances')

reboot()
for(const [k,mode] of [['H',19],['L',7]]){
 hit(k,mode);hit(' ',resumeTitle)
}
hit('S',5);hit('5',5);hit('D',5)
hit('\r',8);hit('N',5);hit('T',8);hit('Y',resumeTitle)
hit('G',21);hit('1',22);hit('\r',8);hit('N',21)
hit(' ',5);hit('T',8);hit('Y',resumeTitle)
hit(' ',summary);hit('N',8);hit('N',summary)
label(152,48,'REGULAR')
replayDeal(m,[1,2,3,4]);hit('\r',[2,11,12,13]);hit('S',14)
assert.equal(m.saved[12],1)
assert.equal(m.saved[123],10)
hit('T',8);hit('Y',resumeTitle)
hit(' ',summary);hit('N',8);hit('Y',2)
hit('G',39);label(8,24,0);label(72,152,2000)
console.log('Help, Records, Setup, Modes and cancelled New match protect progress')

const symbols=JSON.parse(readFileSync('tools/symbols.json'))
function fresh(){
 m=new Spectrum(tape);until(1);hit('G',21)
}
for(let id=1;id<=8;id++){
 fresh()
 const play=id===6?26:33
 hit(String(id),22);hit('\r',play)
 const start=m.saved.slice()
 reboot();hit(' ',summary);hit('\r',play)
 assert.equal(m.readMemory(symbols.eventId),id)
 assert.deepEqual(m.saved,start)
 if(id===4){
  hit('F',31);reboot();hit(' ',summary);label(24,120,'20/40')
  replayDeal(m,[1,2,3,4]);hit('\r',[33,34,35,36])
 }
 hit('S',23);hit('X',8);hit('Y',21)
 hit(' ',5);hit('T',8);hit('Y',1)
}
console.log('All eight events resume, sudden death doubles, confirmed quit clears the game')
fresh()
hit('1',22);hit('\r',33)
stageMatchPoint(m,symbols,true);hit('C',30)
const won=m.saved.slice()
hit(' ',25);hit('T',8);hit('N',25);hit('T',8);hit('Y',resumeTitle)
assert.deepEqual(m.saved,won)
reboot()
hit(' ',summary);label(176,16,'ROUND 2');label(24,48,'RUBY')
hit('\r',33)
assert.deepEqual(m.saved,won)
stageMatchPoint(m,symbols,false);hit('C',30)

const lost=m.saved.slice()
m=new Spectrum(tape);m.saved.set(lost);until(1)
console.log('Intermediate win saves the next round at payout, elimination ends the run')
fresh()
hit('9',42);hit('\r',43);hit('\r',33)
hit('F',31);hit('S',45);hit('T',8);hit('Y',resumeTitle)
hit('G',21);hit('9',43);hit('\r',8);hit('N',43)
hit('N',8);hit('N',43);reboot()
hit(' ',summary);label(24,88,1990);label(176,16,'ROUND 1')
replayDeal(m,[1,2,3,4]);hit('\r',[33,34,35,36])
hit('S',45);hit('X',8);hit('Y',43)
hit(' ',21);hit(' ',5);hit('T',8);hit('Y',1)
console.log('League saves the unfinished fixture, protects it and allows explicit abandonment')

m=new Spectrum(tape);until(1);hit('S',5);hit('5',5);hit('\r',2)
stageRiverCall(m,symbols,parseCards('Kc Kd As Ah 2s 4h 6d 8c Td'),[400,400])
hit('C',9);reboot();hit(' ',summary);label(24,88,400)
for(let deal=0;deal<10;deal++){
 replayDeal(m,[1,2,3,4]);hit(deal?' ':'\r',[2,9,11,12,13])
 if(m.readMemory(0x5b13)===9)continue
 const word=a=>m.readMemory(a)+256*m.readMemory(a+1)
 const chips=word(symbols.stack)+word(symbols.current)
 const matched=Math.min(chips,4000-chips)
 stageRiverCall(m,symbols,parseCards('As Ah Kc Kd 2s 4h 6d 8c Td'),[chips-matched,4000-chips-matched])
 hit('C',9)
 if(chips>=2000)break
}
assert(m.saved[awards.milestones]&comeback)
assert(m.saved[awards.milestones]&8)
assert.equal(m.saved[awards.rivals],1)
m=new Spectrum(tape);until(1);hit(' ',2)
hit('S',14);hit('4',37);hit('2',14);hit('4',37);hit('1',14)
hit('T',8);hit('Y',resumeTitle)
reboot();hit(' ',summary);hit('\r',2)
stageMatchPoint(m,symbols,true);hit('C',9)
assert.equal(m.saved[awards.rivals],0)
console.log('Resuming preserves comeback, Expert and rival eligibility')

for(const change of ['preview','play']){
 m=new Spectrum(tape);until(1);hit('S',5);hit('5',5);hit('\r',2)
 hit('S',14);hit('5',14)
 if(change==='play'){hit('\r',2);hit('S',14)}
 hit('5',14);hit('5',14);hit('\r',2)
 reboot();hit(' ',summary);hit('\r',2)
 stageMatchPoint(m,symbols,true);hit('C',9)
 assert.equal(!!(m.saved[awards.milestones]&8),change==='preview','Expert after '+change)
}
console.log('Only playing at a lower skill cancels Expert eligibility')
