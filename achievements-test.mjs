// Use the released keyboard, save format and visible Spectrum pixels.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Spectrum} from './src/machine.js'
import {controls,stageRiverCall} from './tools/spectrum-test.mjs'
import {best} from './tools/kev.js'

const tape=readFileSync('dist/HeadsUpHoldEm128K.tap')
const s=JSON.parse(readFileSync('tools/symbols.json'))
const start=470,profile=i=>22+77*i,enter='\r'
let m
const {hit,until,label}=controls(()=>m)
const read=a=>m.readMemory(a),word=a=>read(a)+256*read(a+1)
const earned=(player=0)=>[...m.saved.slice(start+player*4,start+player*4+4)]
function boot(save){
 m=new Spectrum(tape)
 if(save)m.saved.set(save)
 until(1)
}
boot()
const clean=m.saved.slice()
// These v25 fields are totals, followed by one specific lucky win.
// A best hand can also have been lost or split.
const legacy=clean.slice()
legacy[profile(0)+29]=1 // best hand was a royal
const p=profile(1)
for(const offset of [7,9,15,17,19,21,23,25,47])legacy[p+offset]=5
legacy[p+39]=95
legacy.set([12,11,25,24,8,9,13,14,10],p+59)
legacy[430+10+8]=1
for(let i=0;i<8;i++)legacy[364+2*16+i*2]=1
legacy[profile(3)+23]=3
legacy.set([1,2,255,0],start+3*4)
boot(legacy)
assert.deepEqual(earned(),[0,0,0,0])
assert.deepEqual(earned(1),[251,143,0,0])
assert.deepEqual(earned(2),[0,80,15,255])
assert.deepEqual(earned(3),[1,35,255,0])
assert.deepEqual(m.saved.slice(0,start),legacy.slice(0,start))
const migrated=m.saved.slice()
boot(migrated)
assert.deepEqual(m.saved,migrated)
console.log('Four independent profiles, proven winning cards, events, streaks and titles migrated')

// Set the public state just before a river call. The real tape transfers
// the pot and evaluates the rival. best() enumerates five-card subsets.
const cards=str=>str.split(' ').map(([r,c])=>'23456789TJQKA'.indexOf(r)+13*'shcd'.indexOf(c))
const win='As Ah Kc Kd 2s 4h 6d 8c Td'
const lose='Kc Kd As Ah 2s 4h 6d 8c Td'
const split='2h 3h 4d 5d Ts Js Qs Ks As'
function river(deal,afterCall=[1000,1000]){
 const list=cards(deal),board=list.slice(4)
 assert.equal(new Set(list).size,9)
 const human=best([...list.slice(0,2),...board]),cpu=best([...list.slice(2,4),...board])
 stageRiverCall(m,s,list,afterCall)
 return human===cpu?2:Number(cpu<human)
}
for(const [deal,flags] of [
 [win,3],[lose,0],[split,0],
 ['As Ks Qh Qd 2s 5s 9s 3h Td',11],
 ['As Ah Qh Qd Ad 5s 5c 3h Td',27],
 ['As Ah Qh Qd Ad Ac 5c 3h Td',59],
 ['8s 7s Qh Qd 6s 5s 4s 3h Td',123],
 ['As Ks Qh Qd Js Ts Qs 3h Td',251],
 ['Ks Kc As Ah Kh Kd Ac Ad 3s',0]
]){
 boot();hit(' ',2)
 const winner=river(deal)
 hit('C',9)
 assert.equal(read(s.winner),winner)
 assert.deepEqual(earned(),[flags,0,0,0],deal)
 const prior=m.saved.slice()
 hit('G',39);hit(' ',9)
 assert.deepEqual(m.saved,prior)
 boot(prior)
 assert.deepEqual(m.saved,prior)
 // Remove the new checklist bytes to simulate the same record in v25.
 // A sole, outright showdown win proves the rank even without Lucky Win.
 const earlier=prior.slice()
 earlier.fill(0,start)
 boot(earlier)
 assert.deepEqual(earned(),[flags,0,0,0],'Legacy single showdown '+deal)
}
boot();hit(' ',2)
river('Ks Kc As Ah Kh Kd Ac Ad 3s');hit('C',9)
hit(' ',[2,9,11,12])
if(read(0x5b13)===9)hit(' ',2)
river(win);hit('C',9)
const mixed=m.saved.slice()
mixed.fill(0,start)
boot(mixed)
assert.equal(earned()[0],3,'A separate win does not prove that the quads won')
boot();hit(' ',2)
river(win,[0,0]);hit('C',9)
assert.equal(earned()[0],7)
console.log('Outright showdown wins, all-in, five nested hand tiers, lost quads and shared royal passed')

const withRun=n=>{
 const save=clean.slice()
 for(const off of [7,9,23,25])save[profile(0)+off]=n
 return save
}
for(const [n,deal,expected] of [[2,win,1],[4,win,3],[4,split,1],[4,lose,1]]){
 boot(withRun(n));hit(' ',2)
 river(deal);hit('C',9)
 assert.equal(earned()[1],expected)
 assert.equal(m.saved[profile(0)+25],deal===win?n+1:0)
}
boot();hit('S',5);hit('5',5);hit(enter,2)
river(win,[0,0]);hit('C',9)
assert.deepEqual(earned(),[7,12,1,0])
for(let id=1;id<8;id++){
 hit('S',15);hit('4',37);hit(String(id+1),15);hit(enter,2)
 river(win,[0,0]);hit('C',9)
 assert.equal(earned()[2],(2<<id)-1)
}
assert.deepEqual(earned(),[7,47,255,0])
boot();hit(' ',2)
for(const id of ['8','1']){
 hit('S',14);hit('4',37);hit(id,14);hit(enter,2)
}
river(win,[0,0]);hit('C',9)
assert.deepEqual(earned(),[7,4,0,0],'Switching away and back cannot earn a rival')
console.log('Streak thresholds, split and loss resets, Expert, eight rivals and mid-match changes passed')

// Recover the deficit on a later hand, then win. Neither a low starting
// stack nor a stack temporarily at zero during an all-in counts.
for(const low of [400,401]){
 boot();hit(' ',2)
 river(lose,[low,low]);hit('C',9)
 assert.equal(word(s.stack),low)
 assert.equal(earned()[1],0)
 hit(' ',[2,11,12,9])
 // The CPU can fold its small blind before the player acts.
 if(read(0x5b13)===9){
  assert.equal(read(s.folded),1)
  hit(' ',2)
 }
 river(win,[0,0]);hit('C',9)
 assert.equal(earned()[1],low===400?20:4,'Comeback from '+low+' of 4000')
 if(low===400){
  const completed=m.saved.slice()
  boot(completed)
  assert.deepEqual(m.saved,completed)
 }
}
boot();hit(' ',2)
river(lose,[200,200]);hit('C',9)
hit('S',14);hit('N',8);hit('Y',2)
river(win,[0,0]);hit('C',9)
assert.equal(earned()[1],4)
console.log('Comeback boundary at 10 percent, save and match reset passed')

const list=49
const pages=['HANDS','MILESTONES','RIVALS','EVENTS']
function checkPage(i,bits,count,player,newBits=0){
 label(12,12,'SEAT '+(player+1))
 label(80,12,pages[i])
 if(i===1){
  label(32,84,'WIN A MATCH ON EXPERT')
  label(32,100,'WIN A MATCH FROM 10% OR LESS')
 }
 label(204,12,count+'/32')
 for(let j=0;j<8;j++){
  const bit=1<<j
  label(208,36+16*j,newBits&bit?'NEW':bits&bit?'YES':'-')
 }
 for(let c=0;c<32;c++)assert.equal(m.screen[6144+3*32+c],c<count?96:72)
}
// Leaderboard order differs from seat order. A alone opens the active
// profile. The individual record must follow the selected player.
boot(migrated)
hit('L',7)
const board=m.screen.slice()
hit('A',list)
checkPage(0,0,0,0)
hit('1',list)
checkPage(3,0,0,0)
hit(' ',7)
assert.deepEqual(m.screen,board)
hit('1',10)
const record=m.screen.slice()
hit('A',list)
for(let i=0;i<4;i++){
 checkPage(i,[251,143,0,0][i],12,1)
 hit('2',list)
}
hit(' ',10)
assert.deepEqual(m.screen,record)
hit(' ',7)
assert.deepEqual(m.saved,migrated)
console.log('Four checklist pages, progress bar, sorted profile selection and return passed')

boot();hit(' ',2)
river(win);hit('C',9)
const saved=m.saved.slice()
label(8,169,'A NEW',1)
hit('A',list)
checkPage(0,3,2,0,3)
hit(' ',9)
assert.deepEqual(m.saved,saved)
boot(saved);hit(' ',2)
river(win);hit('C',9)
label(8,169,'A AWARDS',1)
hit('A',list)
checkPage(0,3,2,0)
hit(' ',9)
boot();hit(' ',2);hit('F',9)
const memory=m.readMemory.bind(m)
m.readMemory=a=>{
 if(a===s.h+2||a===s.h+3)assert.fail('Checklist read a hidden card')
 return memory(a)
}
hit('A',list);checkPage(0,0,0,0)
m.readMemory=memory
hit(' ',9)
console.log('New awards appear once, payout survives review and folded cards stay private')
