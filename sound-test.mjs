import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Spectrum} from './src/machine.js'
import {saveOffsets,controls,lastRound,parseCards,replayDeal,stageRiverCall} from './tools/spectrum-test.mjs'

const tape=fs.readFileSync('dist/HeadsUpHoldEm128K.tap')
const symbols=JSON.parse(fs.readFileSync('tools/symbols.json'))
let m=new Spectrum(tape)
const {hit,until}=controls(()=>m)
until(1)

// Observe channel C at 50 Hz alongside the visible screen changes.
function hear(play){
 const frames=[],levels=[],flips=[],rhythm=[],frame=m.frame,io=m.writePort
 m.frame=()=>{
  frame.call(m)
  const a=m.ay
  levels.push(a[10])
  rhythm.push([a[0],a[1],a[2],a[3],a[8],a[9]])
  frames.push(a[10]&&!(a[7]&4)?a[4]+256*a[5]:0)
 }
 m.writePort=(p,v)=>{
  const before=m.ula
  io.call(m,p,v)
  if(before!==m.ula&&m.ula===5)flips.push(frames.length)
 }
 try{play()}finally{m.frame=frame;m.writePort=io}
 return {frames,levels,flips,rhythm}
}
function deal(){
 replayDeal(m,[1,2,3,4])
 return hear(()=>hit(' ',[2,11,13,9]))
}
const profile=m.saved.slice()
const first=deal()
const shuffle=({frames,flips})=>frames.slice(0,flips[0]-1).filter(Boolean)
assert(new Set(shuffle(first)).size>=4,'riffle before the blinds')
hit('F',9)
const second=deal()
assert.notDeepEqual(shuffle(first),shuffle(second),'vary the next shuffle')

// Two seven-frame chip flights precede the four flying card backs.
const flight=(i,n)=>first.frames.slice(first.flips[i],first.flips[i]+n)
const swishes=[14,15,16,17].map(i=>flight(i,3))
assert(swishes.every(notes=>notes.every(Boolean)),'hear every card')
assert(new Set(swishes.map(String)).size>=2,'vary the swishes')
assert.notDeepEqual(flight(0,7),flight(7,7),'vary the chip clinks')
assert(flight(0,7).some((n,i,notes)=>i&&Math.abs(n-notes[i-1])>20),'distinct chip strikes')

const frequencyHz=period=>1773400/(16*period)
// Listen to channel C during the first 140 ms of each chip movement.
function checkChips(play,flip){
 const start=play.flips.at(flip)
 const tones=play.frames.slice(start,start+7)
 const levels=play.levels.slice(start,start+7)
 assert.equal(tones.length,7)
 assert(tones.every(period=>period&&frequencyHz(period)<950),'chip pitches below 950 Hz')
 assert(Math.max(...levels)<=10,'quiet chip impacts')
 const second=levels.findIndex((v,i)=>i>0&&v>levels[i-1])
 assert(second>0&&levels[second]<levels[0]&&levels.at(-1)<=2,'softer second tap and quick fade')
}
checkChips(first,0)
checkChips(first,7)

function start(event){
 m=new Spectrum(tape)
 until(1)
 if(event){hit('G',21);hit(event,22);hit('\r',event==='6'?26:33)}
 else deal()
}
function settle(hand,stacks=[1800,1800],mode=9,key='C'){
 stageRiverCall(m,symbols,parseCards(hand),stacks)
 return hear(()=>{
  hit(key,mode)
  for(let i=0;i<40;i++)m.frame()
 })
}
const royal='Ac 2d 9c 6d Tc Jc Qc Kc 3s'
const rare=[
 ['As Ah Kc Kd Ac 7s 2d 9d Ad',4],
 ['9c 8c 7h 7s 7c 6c 5c 7d 2s',5],
 [royal,5]
]
const calls=rare.map(([hand,count])=>{
 start()
 const {frames,flips}=settle(hand)
 // The final nine swaps are the pot, seven payout frames and the prompt.
 const cues=flips.slice(-9-count,-9).map(t=>frames.slice(t,t+5).filter(Boolean))
 assert.equal(cues.filter(a=>a.length).length,count===4?2:5,'sound with every highlight')
 return cues.flat()
})
assert.equal(new Set(calls.map(String)).size,3,'distinct rare-hand cues')

const result=({frames,flips})=>frames.slice(flips.at(-1))
const ordinary='As Ah Kc Kd Ac 7s 2d 9d 3h'
for(const event of [null,'1','6']){
 start(event)
 const last=result(settle(event==='6'?royal:ordinary,[0,0],event?30:9))
 assert(last.filter(Boolean).length>=18&&last.at(-1)===0,'brief match fanfare')
 assert(new Set(last.filter(Boolean)).size>=3)
}
function trophy(mode){
 const {frames,flips}=hear(()=>hit(' ',mode))
 const ceremony=frames.slice(flips[0],flips.at(-1))
 assert(ceremony.filter(Boolean).length>=50,'longer trophy fanfare')
 assert.equal(ceremony.at(-1),0,'finish before the result')
}
trophy(24)
const silent=play=>assert(!hear(play).frames.some(Boolean),'unexpected sound')
hit('G',39)
silent(()=>hit(' ',24))

for(const season of [lastRound.shared,lastRound.sole,lastRound.cpuOnly]){
 m=new Spectrum(tape)
 m.saved.set(profile)
 m.saved.set(season,saveOffsets.season)
 until(1)
 hit('G',21);hit('9',43)
 replayDeal(m,lastRound.seed);hit('\r',33)
 const won=season===lastRound.cpuOnly
 const final=settle(won?ordinary:'Kc Kd As Ah Ac 7s 2d 9d Ad',[0,0],48)
 assert.equal(result(final).filter(Boolean).length>=18,won,'fixture win only')
 if(won)silent(()=>hit(' ',46))
 else trophy(46)
 hit('F',44)
 silent(()=>hit(' ',46))
}

for(const [hand,key] of [[ordinary],['7h 2h 9d 8s Tc Jc Qc Kc Ac'],[royal,'F'],['Kc Kd As Ah Ac 7s 2d 9d Ad']]){
 start()
 const paid=settle(hand,undefined,9,key)
 if(hand===ordinary){
  checkChips(paid,-8)
  const win=result(paid).filter(Boolean)
  assert(win.length&&win.every(period=>frequencyHz(period)<850),'lower ordinary win tone')
  assert(Math.max(...paid.levels.slice(paid.flips.at(-1)-1))<=8,'gentle win after payout')
 }
 // At most a call, a payout and the ordinary result sound.
 assert(paid.frames.filter(Boolean).length<=24,'no celebration on '+hand)
 hit('H',19)
 silent(()=>hit(' ',9))
}

m=new Spectrum(tape)
until(1)
hit('S',5);hit('W',5)
silent(()=>{hit('G',21);hit('6',22);hit('\r',26)})
assert(!settle(royal,[0,0],30).frames.some(Boolean))
silent(()=>hit(' ',24))

// Identical keyboard timing with music on. Sound FX may take the upper
// chord note, but the lead and bass must continue on precisely the beat.
function mix(effects){
 m=new Spectrum(tape)
 until(1)
 hit('S',5);hit(effects?'Z':'W',5);hit('Q',5)
 // A riffle can take the deal across a frame boundary. Compare from
 // the same input through the entire deal, payout and presentation.
 let ceremony
 const played=hear(()=>{
  hit('G',21);hit('6',22);hit('\r',26)
  settle(royal,[0,0],30)
  ceremony=hear(()=>hit(' ',24))
 })
 return {rhythm:played.rhythm,frames:ceremony.frames}
}
const on=mix(true),off=mix(false)
assert(on.rhythm.some(notes=>notes[4]&&notes[5]))
assert(Math.abs(on.rhythm.length-off.rhythm.length)<=1)
const duration=Math.min(on.rhythm.length,off.rhythm.length)
assert.deepEqual(on.rhythm.slice(0,duration),off.rhythm.slice(0,duration))
assert(on.frames.filter(Boolean).length>off.frames.filter(Boolean).length+30)
console.log('Shuffle, cards, chips, rare hands, matches, trophies, exclusions, returns and Sound FX mute passed')
