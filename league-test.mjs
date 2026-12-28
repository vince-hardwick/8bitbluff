// Exercise the shipped keyboard, screen and save format. Read the fixture
// names from the pixels so the reference needs no knowledge of the draw.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {playerFields,saveOffsets,controls,stageMatchPoint,awards,allRivals,leagueTitle,presentation,checkTrophy,replayDeal,lastRound} from './tools/spectrum-test.mjs'
import {faces} from './tools/tiles.js'
import {best} from './tools/kev.js'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
const names=['REX','ACE','RUBY','DUKE','PEARL','SPIKE','TESS','IVY','YOU']
const enter='\r',intro=42,table=43,fixtures=44
const seasonStart=saveOffsets.season,seasonBytes=10,resultStart=seasonStart+3
const seasonEnd=seasonStart+seasonBytes
let m
const {hit,until,label}=controls(()=>m)
function boot(save){
 m=new Spectrum(tape)
 if(save)m.saved.set(save)
 until(1)
}
function open(prompt){
 hit('G',21)
 const caption='1-8 EVENTS    9 LEAGUE'
 const width=[...caption].reduce((n,ch)=>n+faces[1][(ch.charCodeAt(0)-32)*8],0)
 label(128-(width>>1),162,caption,1)
 hit('9',prompt)
}
function player(x,y){
 for(const name of names){
  try{label(x,y,name);return name}catch(e){if(!(e instanceof assert.AssertionError))throw e}
 }
 assert.fail('Unknown player at '+x+','+y)
}

boot()
const original=m.saved.slice()
open(intro)
hit(enter,table)
const fresh=m.saved.slice()
assert.deepEqual(fresh.slice(0,seasonStart),original.slice(0,seasonStart))
assert.notDeepEqual(fresh,original)
hit('F',fixtures)
const draw=[],byes=[],pairs=new Set()
for(let r=1;r<=9;r++){
 label(16,16,'ROUND '+r+'/9')
 const round=[]
 for(let i=0;i<4;i++){
  const y=48+24*i
  const pair=[player(16,y),player(96,y)]
  label(176,y,'-')
  pairs.add([...pair].sort().join('/'))
  round.push(pair)
 }
 draw.push(round)
 byes.push(player(96,144))
 assert.deepEqual([...round.flat(),byes.at(-1)].sort(),[...names].sort())
 hit('2',fixtures)
}
assert.equal(pairs.size,36)
assert.equal(new Set(byes).size,9)
label(16,16,'ROUND 1/9')
hit('1',fixtures)
label(16,16,'ROUND 9/9')
hit(' ',table)
assert.deepEqual(m.saved,fresh)
console.log('Nine unique byes, 36 different fixtures, no early results or changes while browsing')

const s=JSON.parse(readFileSync('tools/symbols.json'))
const read=a=>m.readMemory(a),word=a=>read(a)+256*read(a+1)
const pocket=()=>[...Array.from({length:4},(_,i)=>read(s.h+i)),word(s.pot),word(s.hand)]
const rival=r=>draw[r].find(pair=>pair.includes('YOU'))?.find(n=>n!=='YOU')
const pause=45,matchDone=48
boot(fresh)
hit('S',5)
hit('5',5) // Free play now Expert. This season stays Regular.
hit('D',5)
open(table)
const matchFrames=hit(enter,33)
assert.equal(names[read(s.eventCfg+18)],rival(0))
assert.equal(read(s.eventCfg+10),1)
assert.equal(m.saved[12],2)
assert.equal(m.saved[saveOffsets.timer],10)
assert.deepEqual([0,2,4,6,8].map(i=>word(s.eventCfg+i)),[10,20,2000,2000,10])
assert.deepEqual([word(s.stack),word(s.stack+2),word(s.pot)],[1990,1980,30])
const before=pocket(),pending=m.saved.slice()
hit('S',pause)
for(let i=0;i<510;i++)m.frame()
hit('X',8);hit('N',pause);hit(' ',33)
assert.deepEqual(pocket(),before)
hit('S',pause);hit('X',8);hit('Y',table)
assert.deepEqual(m.saved.slice(0,saveOffsets.game),pending.slice(0,saveOffsets.game))
assert.equal(m.saved[saveOffsets.game],0)
hit(enter,33)
assert.equal(names[read(s.eventCfg+18)],rival(0))
hit('S',pause);hit('T',8);hit('Y',56)
assert.deepEqual(m.saved,pending)
open(table)
console.log('Season skill locked, timer paused, abandonment and replay preserved the fixture. Match start frames',matchFrames)

let deals=0,splits=0
function resolve(round,win){
 const other=rival(round),hands=[]
 if(other){
  if(m.saved[saveOffsets.game]){hit(enter,8);hit('Y',33)}
  else hit(enter,33)
  assert.equal(names[read(s.eventCfg+18)],other)
  stageMatchPoint(m,s,win)
 }
 // Observe cards at the bank 7 scoring interface after the real match.
 const memory=m.readMemory.bind(m)
 m.readMemory=a=>{
  if(m.page===7&&a===0xdd03&&(!other||memory(s.finished))){
   const {hl}=m.cpu.regs
   hands.push(Array.from({length:7},(_,i)=>memory(hl+i)))
  }
  return memory(a)
 }
 // The browser may persist the profile at any frame, including on blur.
 const tick=m.frame.bind(m),before=m.saved.slice(),snapshots=[]
 if(other)m.frame=()=>{
  tick()
  snapshots.push(m.saved.slice())
 }
 const frames=other?hit('C',matchDone):hit(enter,table)
 m.frame=tick
 m.readMemory=memory
 if(other){
  assert.equal(m.saved[seasonStart],round+1)
  assert.equal(m.saved[playerFields.matches],before[playerFields.matches]+1)
  assert.equal(m.saved[playerFields.matchWins],before[playerFields.matchWins]+Number(win))
  for(const save of snapshots){
   assert.deepEqual(save,save[seasonStart]===round?before:m.saved,'Partial profile saved during settlement')
  }
  assert.equal(word(s.stack),win?4000:0)
  assert.equal(word(s.stack+2),win?0:4000)
 }
 const results=draw[round].map(pair=>{
  if(pair.includes('YOU'))return win?'YOU':other
  const points=[0,0]
  while(!points.includes(2)){
   const a=hands.shift(),b=hands.shift()
   assert(a&&b,'Expected a two-player showdown')
   assert.deepEqual(a.slice(2),b.slice(2))
   assert([...a,...b].every(c=>c<52))
   assert.equal(new Set([...a,...b]).size,9)
   const diff=best(a)-best(b)
   deals++
   if(diff)points[+(diff>0)]++
   else splits++
  }
  return pair[points.indexOf(2)]
 })
 assert.equal(hands.length,0)
 return {results,frames}
}
const first=resolve(0,true)
assert.deepEqual(m.saved.slice(saveOffsets.events,seasonStart),pending.slice(saveOffsets.events,seasonStart))
const settled=m.saved.slice()
assert.equal(settled[awards.rivals],1<<names.indexOf(rival(0)),'Simulated matches cannot earn rival wins')
hit('A',49);hit(' ',matchDone)
hit('G',39);hit(' ',matchDone)
hit(' ',table)
assert.deepEqual(m.saved,settled)
boot(settled)
open(table)
hit('F',fixtures)
label(16,16,'ROUND 2/9')
hit('1',fixtures)
for(const [i,name] of first.results.entries())label(176,48+24*i,name)
hit(' ',table)
console.log('First round survived Graph and reload, eight event awards untouched')

const final=46,bye=47
// Work from lists of defeated opponents, independent of the native
// fixture order, save representation and ranking implementation.
const beaten=Object.fromEntries(names.map(n=>[n,[]]))
const count=Object.fromEntries(names.map(n=>[n,0]))
function standings(r,results){
 draw[r].forEach((pair,i)=>{
  const won=results[i]
  beaten[won].push(pair.find(n=>n!==won))
  for(const n of pair)count[n]++
 })
 const wins=n=>beaten[n].length
 const direct=n=>beaten[n].filter(other=>wins(other)===wins(n)).length
 const score=n=>wins(n)*100+direct(n)
 const order=names.map(score).sort((a,b)=>b-a)
 const seen=new Set()
 for(let i=0;i<9;i++){
  const y=40+i*12,n=player(40,y)
  seen.add(n)
  assert.equal(score(n),order[i])
  label(16,y,order.indexOf(score(n))+1)
  label(104,y,count[n])
  label(128,y,wins(n))
  label(152,y,count[n]-wins(n))
  label(176,y,direct(n))
  label(216,y,3*wins(n))
 }
 assert.equal(seen.size,9)
}
standings(0,first.results)
let byeTime
for(let round=1;round<9;round++){
 const save=m.saved.slice()
 const {results,frames}=resolve(round,true)
 if(rival(round)){
  const images=presentation(m,()=>hit(' ',round===8?final:byes[round+1]==='YOU'?bye:table))
  if(round===8)checkTrophy(images,'LEAGUE','CHAMPION')
  else assert.equal(images.length,0)
 }
 else{
  assert.deepEqual(m.saved.slice(0,seasonStart),save.slice(0,seasonStart))
  assert.deepEqual(m.saved.slice(awards.hands),save.slice(awards.hands),'No achievements on a bye')
  byeTime=frames
 }
 standings(round,results)
 assert.deepEqual(m.saved.slice(saveOffsets.events,seasonStart),pending.slice(saveOffsets.events,seasonStart))
}
assert.equal(word(s.lib+playerFields.played),8) // Only the eight actual hands
assert.equal(word(s.lib+playerFields.matches),8) // Eight matches
label(88,16,'TITLES 1',1)
const champion=m.saved.slice()
assert.equal(champion[awards.rivals],255)
assert.equal(champion[awards.milestones]&(allRivals|leagueTitle),allRivals|leagueTitle,'All rivals and League title')
assert.equal(champion[awards.events],0,'League is separate from the eight events')
boot(champion)
hit('G',21)
assert.equal(presentation(m,()=>hit('9',final)).length,0,'saved result must not replay')
label(88,16,'TITLES 1',1)
label(40,40,'YOU')
hit('F',fixtures)
label(16,16,'ROUND 9/9')
assert.equal(presentation(m,()=>hit(' ',final)).length,0,'return from fixtures')
assert.deepEqual(m.saved,champion)
console.log('All nine tables checked, 28 CPU fixtures,',deals,'showdowns including',splits,'splits, bye frames',byeTime)

hit('N',8);hit('N',final)
assert.deepEqual(m.saved,champion)
hit('N',8);hit('Y',table)
label(88,16,'TITLES 1',1)
hit(enter,33)
assert.equal(read(s.eventCfg+10),2,'New season uses current difficulty')
hit('S',pause);hit('X',8);hit('Y',table)
const restarted=m.saved.slice(seasonStart,seasonEnd)
hit(' ',21);hit(' ',5);open(table)
label(88,16,'TITLES 1',1)
assert.deepEqual(m.saved.slice(seasonStart,seasonEnd),restarted)
const priorWins=word(s.lib+playerFields.matchWins)
hit(enter,33);stageMatchPoint(m,s,false);hit('C',matchDone)
hit(' ',table)
assert.equal(m.saved[seasonStart],1)
assert.equal(word(s.lib+playerFields.matches),9)
assert.equal(word(s.lib+playerFields.matchWins),priorWins)
boot(m.saved.slice())
open(table)
label(16,152,'ROUND 2/9')
hit('N',8);hit('Y',table)
label(16,152,'ROUND 1/9')
const nextSeason=m.saved.slice(seasonStart,seasonEnd)
assert(nextSeason[2]<8,'valid new opponent rotation')
restarted[2]=nextSeason[2]
assert.deepEqual(nextSeason,restarted)
console.log('New seasons, retained title, loss after restart and in-progress restart passed')

// A legal saved season with a nine-way tie. Each player beat the next
// four around a circle, so both wins and wins within the group are four.
const tied=champion.slice()
tied.fill(0,resultStart,resultStart+5)
for(const [i,[a,b]] of draw.flat().entries()){
 if((names.indexOf(a)-names.indexOf(b)+9)%9<=4)tied[resultStart+(i>>3)]|=1<<(i&7)
}
boot(tied)
open(final)
for(let i=0;i<9;i++){
 const y=40+12*i
 for(const [x,n] of [[16,1],[104,8],[128,4],[152,4],[176,4],[216,12]])label(x,y,n)
}
assert.deepEqual(m.saved,tied)
console.log('Fully tied table shares first place without duplicating titles on load')

// Eight completed rounds, then the same final deal and CPU fixtures.
// After a loss, Ace and YOU share five wins and two head-to-head wins.
// After a win in the second season, only Rex, Ace and Ruby share first.
for(const [results,win,title] of [
 [lastRound.shared,false,'SHARED TITLE'],
 [lastRound.cpuOnly,true,null],
 [lastRound.sole,false,'CHAMPION']
]){
 const last=fresh.slice()
 last.set(results,seasonStart)
 boot(last);open(table)
 replayDeal(m,lastRound.seed);hit(enter,33)
 stageMatchPoint(m,s,win);hit('C',matchDone)
 assert.equal(m.saved[resultStart+4],win?10:2)
 assert.equal(m.saved[seasonStart+8],Number(!!title))
 const ceremony=presentation(m,()=>hit(' ',final))
 if(title)checkTrophy(ceremony,'LEAGUE',title)
 else assert.equal(ceremony.length,0,'a CPU-only title must not celebrate')
}
console.log('Shared and sole titles after losing the final fixture, and CPU-only shared first passed')

boot(fresh)
open(table)
resolve(0,false)
console.log('Each saved frame held a whole profile through both wins and losses')

// Browsing or declining to leave free play must preserve the live hand.
boot(fresh)
hit(' ',2)
const live=pocket(),screen=m.screen.slice()
hit('S',14);open(table);hit(enter,8);hit('N',table)
hit(' ',21);hit(' ',14);hit(enter,2)
assert.deepEqual(pocket(),live)
assert.deepEqual(m.screen,screen)
hit('S',14);open(table);hit(enter,8);hit('Y',33)
assert.equal(names[read(s.eventCfg+18)],rival(0))
console.log('Switch from a live game requires confirmation and cancellation restores the hand')
