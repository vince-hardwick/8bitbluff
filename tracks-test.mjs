import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Spectrum} from './src/machine.js'
import {saveOffsets,controls,stageMatchPoint,lastRound,replayDeal} from './tools/spectrum-test.mjs'

const tape=fs.readFileSync('dist/HeadsUpHoldEm128K.tap')
let m
const {until,hit,label}=controls(()=>m)
function boot(save){
 m=new Spectrum(tape)
 if(save)m.saved.set(save)
 until(1)
}
const titles=['AUTO','ORIGINAL RAGS','THE CUT CARD RAG','DOUBLE OR NOTHING',
 'VELVET TABLE','RIVER SWING','AFTER HOURS','FINAL TABLE']
boot()
hit('S',5)
label(29,168,'TRACKS')
assert.equal(m.screen[6144+21*32+2],104)
hit('A',51)
for(const [i,name] of titles.entries())label(53,24+i*16,name)
label(192,40,'3:27')
label(192,136,'0:56')
const original=m.saved.slice()
hit('7',51)
assert.deepEqual(m.saved,original,'preview only')
hit(' ',5)
assert.deepEqual(m.saved,original,'cancel')
hit('A',51);hit('7',51);hit('\r',5)
const saved=original.slice()
saved[saveOffsets.track]=6
assert.deepEqual(m.saved,saved,'only the soundtrack choice is saved')
boot(saved)
hit('S',5);hit('A',51)
assert.equal(m.screen[6144+15*32+5],96,'saved menu tune selected')
assert.equal(m.ay[8]+m.ay[9],0,'preview respects mute')

const pitch=()=>m.ay[0]+256*m.ay[1]
function advance(n){while(n--)m.frame()}
hit(' ',5);hit('Q',5);hit('A',51)
function preview(key,opening){
 m.key(key,true);advance(1);m.key(key,false)
 advance(1)
 assert.equal(pitch(),opening,'opening of '+titles[Number(key)-1])
 until(51)
}
preview('4',566)
hit('5',51)
assert.equal(pitch(),504,'preview Velvet Table')
hit('\r',5)
boot(m.saved)
advance(1)
assert.equal(pitch(),504,'resume the saved track at the title')
hit('S',5);hit('A',51)
preview('6',300)
preview('7',449)
preview('8',377)
hit(' ',5)
assert.equal(pitch(),504,'cancel restores the saved tune')

// Compare three seconds of chip output across screens. Ignore the
// effects channel, including the clicks and the opening deal.
function hear(play){
 const frame=m.frame,notes=[]
 m.frame=()=>{
  frame.call(m)
  const a=m.ay
  notes.push([pitch(),a[2]+256*a[3],a[8],a[9]])
 }
 try{play()}finally{m.frame=frame}
 return notes
}
function playing(pick=0){
 const save=original.slice()
 save[13]=1;save[saveOffsets.track]=pick
 boot(save)
}
function opening(pick){
 playing(pick)
 return hear(()=>advance(150))
}
const [swing,lounge,final]=[5,6,7].map(opening)
function starts(play,tune){
 const notes=hear(()=>{play();advance(150)})
 const first=notes.findIndex(n=>n.every((v,i)=>v===tune[0][i]))
 assert(first>=0,'missing opening '+tune[0][0])
 assert.deepEqual(notes.slice(first,first+150),tune)
 return notes.slice(first)
}
assert.deepEqual(opening(0),lounge,'Auto starts at the lounge')
starts(()=>hit(' ',2),swing)
for(const id of '12345678'){
 playing()
 hit('G',21);hit(id,22)
 starts(()=>hit('\r',id==='6'?26:33),final)
}

// A single track must repeat at its own tempo. Compare the new leads
// with the written pitches, independently of the bank 7 bar dictionary.
const lengths=[27,24,30,26,34,22].map(n=>128*n)
const names='C Cs D Eb E F Fs G Ab A Bb B'.split(' ')
const written=fs.readFileSync('native/songs.asm','utf8')
const recordings=lengths.map((ticks,i)=>{
 playing(i+2)
 const notes=hear(()=>advance(ticks+150))
 assert.deepEqual(notes.slice(ticks),notes.slice(0,150),titles[i+2]+' loop')
 if(i>=3){
  const lead=written.split(['swing','lounge','final'][i-3]+'A:')[1].split(/\w+B:/)[0]
  const tones=[...lead.matchAll(/db (.+)/g)].flatMap(m=>m[1].split(','))
  assert.equal(tones.length,256)
  let t=0
  for(const token of tones){
   if(token!=='0'){
    const note=token.split('+').at(-1)
    const midi=12*(Number(note.at(-1))+1)+names.indexOf(note.slice(0,-1))
    const period=Math.round(1773400/16/(440*2**((midi-69)/12)))
    assert.equal(notes[t+2][0],period,titles[i+2]+' at '+t)
    assert(notes[t+2][2]>0)
   }
   t+=i===3?(t%26?10:16):ticks/256
  }
 }
 return notes.slice(0,ticks)
})
function follows(play,tune){
 const heard=starts(play,tune.slice(0,150))
 assert.deepEqual(heard,tune.slice(0,heard.length))
}
playing()
// Interrupt the rotation with overlays, a pause and the next hand.
const rotation=[3,0,1,2,3].flatMap(i=>recordings[i])
const mix=starts(()=>{
 hit(' ',2)
 hit('H',19);hit(' ',2);hit('G',39);hit(' ',2)
 hit('S',14);hit('A',51);hit(' ',14);hit('\r',2)
 hit('F',9);hit(' ',[2,11,13,9])
 advance(rotation.length-1200)
},swing)
assert(mix.length>rotation.length-lengths[3])
assert.deepEqual(mix,rotation.slice(0,mix.length),'free play rotation through new hands')

const symbols=JSON.parse(fs.readFileSync('tools/symbols.json'))
for(const league of [false,true]){
 playing()
 hit('G',21)
 if(league){hit('9',42);hit('\r',43)}
 else hit('6',22)
 replayDeal(m,lastRound.seed)
 follows(()=>{
  hit('\r',league?33:26)
  stageMatchPoint(m,symbols,true)
  hit('C',league?48:30);hit(' ',league?43:24)
 },recordings[5])
 starts(()=>hit(' ',21),lounge)
}
playing(7)
const manual=hear(()=>{hit(' ',2);hit('S',14);hit('A',51);hit(' ',14);hit('\r',2)})
assert.deepEqual(manual,recordings[5].slice(0,manual.length),'manual choice overrides Auto')

// Visiting each drawing bank must leave room after the shared header.
// Catch a copy that still overwrites this space on first use.
boot()
const writes=m.writeMemory.bind(m)
m.writeMemory=(a,v)=>{
 if([0,3,4].includes(m.page)&&a>=0xe264&&a<0xe400)
  assert.fail('shared art ran into spare RAM in bank '+m.page)
 writes(a,v)
}
hit('S',5);hit('A',51);hit(' ',5);hit('\r',2)
hit('G',39);hit(' ',2);hit('H',19)
console.log('Six full tracks, previews, Auto rotation, all events, League, saves and shared art passed')
