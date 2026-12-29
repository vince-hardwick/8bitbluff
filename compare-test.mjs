// Optional cross-release check. Run from a clone containing v16, v24 and v26 through v34, and v36–v37.
// Both games execute in the same emulator with the same deterministic inputs.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {Spectrum,FRAME} from './src/machine.js'
import {best} from './tools/kev.js'
import {gameTape,lastRound,parseCards,presentation,raster,replayDeal,stageRiverCall,stageMatchPoint,saveOffsets} from './tools/spectrum-test.mjs'
const release=ref=>path=>execFileSync('git',['show',ref+':'+(path===gameTape&&Number(ref.slice(1))<37?'dist/HeadsUpHoldEm128K.tap':path)])
const prior=release('v16')
const current=path=>fs.readFileSync(path)
const v32=release('v32')
const v33=release('v33')
const v34=release('v34')
const v36=release('v36')
const v37=release('v37')
const modern=read=>read===current||read===v36||read===v37
const single=read=>modern(read)||read===v33||read===v34
// Only the test harness handles four-seat tapes. Compare equivalent fields
// for the first player, excluding the unused seats and format padding.
// Recognise only the two real header sprites. Unbranded pictures, including
// trophy frames, stay intact. Table tests check the replaced pixels separately.
function sharedHeader(source){
 const screen=source.slice()
 if(!(screen[6144]===66&&screen[0]===15||screen[6144]===14&&screen[0]===3))return screen
 const end=screen[256+22]===16&&screen[512+22]===16?22:20
 for(let y=0;y<8;y++)screen.fill(0,256*y,256*y+end)
 screen.fill(0,6144,6144+end)
 return screen
}
// Compare the shared picture outside the changed key captions. The new
// prompts and their keys are checked against the current tape separately.
function priorCaption(screen,prior,row,x,width){
 const pos=raster(x*8,row*8)
 for(let y=0;y<8;y++){
  const p=pos+y*256
  screen.set(prior.slice(p,p+width),p)
 }
 const attr=6144+row*32+x
 screen.set(prior.slice(attr,attr+width),attr)
}
function illustration(source){
 const screen=source.slice()
 for(let y=0;y<40;y++)screen.fill(0,raster(0,y),raster(0,y)+32)
 screen.fill(0,6144,6144+160)
 return screen
}
class Comparison extends Spectrum{
 get screen(){return sharedHeader(super.screen)}
}
class EarlierSpectrum extends Comparison{
 get saved(){return this.banks[5].subarray(0x1e00,0x2000)}
}
class PersonalSpectrum extends Comparison{
 get saved(){return super.saved.subarray(0,141)}
}
function playerData(a){
 if(a.length===179)return Uint8Array.of(...a.slice(0,139),...a.slice(177))
 if(a.length===141)return a.slice()
 assert.equal(a.length,512)
 return Uint8Array.of(0xab,0x33,...a.slice(2,20),a[21],a[428],...a.slice(22,99),
  ...a.slice(332,340),...a.slice(364,380),a[429],...a.slice(430,440),...a.slice(470,474),a[486],0x36,0xa1)
}
function boot(read,profile,bytes=read(gameTape)){
 const latest=single(read)
 const Machine=modern(read)?Comparison:latest?PersonalSpectrum:EarlierSpectrum
 const m=new Machine(bytes),r=m.cpu.regs
 if(profile){
  const p=latest?playerData(profile):profile
  m.saved.set(modern(read)?Uint8Array.of(...p.slice(0,139),...new Uint8Array(38),...p.slice(139)):p)
 }
 const panel=()=>m.banks[5][0x1b13]
 const frames=[]
 function wait(k,mode){
  let n=0
  if(k){
   m.key(k,true);m.frame();m.key(k,false);m.frame();n=2
  }
  while(r.im!==2||panel()!==mode||m.banks[5][0x1b02]){
   if(++n>600)throw Error('Timeout at key '+k+', waiting for panel '+mode)
   m.frame()
  }
  frames.push(n)
 }
 wait('',1)
 if(!latest&&!profile)m.saved.set(Buffer.from('PLAYER\0'),22)
 return {m,r,frames,wait}
}
// The only change to earlier title pictures is one 10-pixel-high
// heart under the red ace. Require identical bytes everywhere else.
function correctedTitle(original){
 const result=original.slice()
 const heart=[
  '..###......',
  '.#####..##.',
  '.#####.####',
  '.##########',
  '.##########',
  '..########.',
  '..#######..',
  '...#####...',
  '...###.....',
  '....#......',
 ]
 for(let y=92;y<112;y++)for(let x=56;x<80;x++){
  // White ink on red paper. Leave the lower card edge untouched.
  if(original[6144+32*(y>>3)+(x>>3)]!==87)continue
  const mask=128>>(x&7)
  if(heart[y-93]?.[x-57]==='#')result[raster(x,y)]&=~mask
  else result[raster(x,y)]|=mask
 }
 return result
}
// Only the four cells containing D DATA change on the title screen.
function sharedTitle(source){
 const screen=illustration(source)
 for(let y=184;y<192;y++)screen.fill(0,raster(176,y),raster(208,y))
 screen.fill(0,6144+23*32+22,6144+23*32+26)
 return screen
}
const v24=release('v24')
const timed=boot(v24)
for(const [key,mode] of [['S',5],['D',5],['5',5],['\r',2],['F',9]])timed.wait(key,mode)
const previous=timed.m.saved.slice()
assert.equal(previous[429],10)
const reference=boot(v24,previous)
const upgraded=boot(current,previous)
assert.deepEqual(sharedTitle(upgraded.m.screen),sharedTitle(correctedTitle(reference.m.screen)))
// Only the new Name label, removed seat number and A Tracks shortcut is allowed to differ in Setup.
function sharedSetup(screen){
 const image=screen.slice()
 for(let y=16;y<24;y++)image.fill(0,raster(16,y),raster(80,y))
 for(let y=16;y<24;y++)image.fill(0,raster(144,y),raster(168,y))
 image.fill(0,6144+2*32+18,6144+2*32+21)
 image.fill(0,6144+2*32+2,6144+2*32+10)
 for(let y=168;y<176;y++)image.fill(0,raster(16,y),raster(72,y))
 image.fill(0,6144+21*32+2,6144+21*32+9)
 return image
}
for(const [key,mode] of [['S',5],['0',38],[' ',5]]){
 reference.wait(key,mode)
 upgraded.wait(key,mode)
 const picture=m=>mode===5?sharedSetup(m.screen):m.screen
 assert.deepEqual(picture(upgraded.m),picture(reference.m),'v24 screen '+mode)
}
upgraded.wait('G',21)
upgraded.wait('9',42)
assert.deepEqual(playerData(upgraded.m.saved),playerData(previous))
console.log('v24 title with corrected heart, Setup and table preview match. Opening League preserves the timer and whole save')

// Win a real match on the previous tape, then browse every shelf.
const v26=release('v26')
const previousGame=boot(v26)
const expectedTitle=correctedTitle(previousGame.m.screen)
const loading=upgraded.m.tape[3].subarray(1,-1)
for(let y=40;y<168;y++)for(let x=0;x<256;x+=8)
 assert.equal(loading[raster(x,y)],expectedTitle[raster(x,y)])
assert.deepEqual(loading.subarray(6304,6144+21*32),Buffer.from(expectedTitle.slice(6304,6144+21*32)))
assert.deepEqual(sharedTitle(boot(current).m.screen),sharedTitle(expectedTitle))
console.log('Title matches v26 with the corrected heart. Loading retains that artwork above its footer')
previousGame.wait(' ',2)
stageMatchPoint(previousGame.m,JSON.parse(v26('tools/symbols.json')),true)
previousGame.wait('C',9)
const withAwards=previousGame.m.saved.slice()
assert.deepEqual([...withAwards.slice(470,474)],[7,4,1,0])
const latestGame=boot(current)
latestGame.wait(' ',2)
stageMatchPoint(latestGame.m,JSON.parse(current('tools/symbols.json')),true)
latestGame.wait('C',9)
assert.deepEqual(playerData(latestGame.m.saved),playerData(withAwards))
for(const game of [previousGame,latestGame])game.wait('A',49)
const times=[previousGame,latestGame].map(game=>game.frames.at(-1))
// All rows above the new T prompt should still match the old checklist.
for(let y=0;y<176;y++){
 const start=raster(0,y)
 assert.deepEqual(latestGame.m.screen.slice(start,start+32),previousGame.m.screen.slice(start,start+32))
}
assert.deepEqual(latestGame.m.screen.slice(6144,6144+22*32),previousGame.m.screen.slice(6144,6144+22*32))
console.log('First checklist after winning a match, frames v26 and current',...times)
assert(times[1]<=times[0],'Opening the checklist should not be slower than v26')
for(const game of [previousGame,latestGame]){
 game.wait(' ',9)
 game.wait('A',49)
}
assert(latestGame.frames.at(-1)<=previousGame.frames.at(-1),'Reopening the checklist should not be slower than v26')
const afterFold=[v26,current].map(read=>{
 const game=boot(read)
 game.wait(' ',2)
 game.wait('F',9)
 game.wait('A',49)
 return game.frames.at(-1)
})
console.log('First checklist after folding, frames v26 and current',...afterFold)
assert(afterFold[1]<=afterFold[0],'Opening the checklist after folding should not be slower than v26')
const gallery=boot(current,withAwards)
gallery.wait('L',10);gallery.wait('T',50)
for(let i=0;i<4;i++)gallery.wait('2',50)
gallery.wait(' ',10)
assert.deepEqual(playerData(gallery.m.saved),playerData(withAwards))
console.log('All 141 personal bytes survived cabinet browsing')
for(const earned of [0,255]){
 const games=[v34,current].map(read=>{
  const g=boot(read)
  g.m.saved.fill(earned,134,138)
  g.wait('L',10);g.wait('T',50)
  return g
 })
 for(let i=0;i<4;i++){
  const cabinet=games[1].m.screen
  priorCaption(cabinet,games[0].m.screen,22,17,5)
  assert.deepEqual(cabinet,games[0].m.screen,'v34 cabinet artwork on page '+i)
  for(const game of games)game.wait('2',50)
 }
}
console.log('All earned and locked cabinet pages match v34 outside the Title hint')

// Previewing other skill settings without leaving Setup never changed
// eligibility for winning the entire match on Expert.
for(const read of [v34,current]){
 const {m,wait}=boot(read)
 for(const [k,panel] of [['S',5],['5',5],['\r',2],['S',14],['5',14],['5',14],['5',14],['\r',2]])wait(k,panel)
 stageMatchPoint(m,JSON.parse(read('tools/symbols.json')),true)
 wait('C',9)
 assert.equal(m.saved[69],1)
 assert(m.saved[saveOffsets.earned+1]&8)
}
console.log('Expert eligibility after previewing other skill levels matches v34')

// Replay the final decision on both tapes. Only the new frames just
// before payout may differ, including on a hand that ends the match.
const v27=release('v27')
const v29=release('v29')
const v30=release('v30')
const v31=release('v31')
const savedGame=boot(v34,withAwards)
savedGame.wait('S',5);savedGame.wait('Q',5)
const savedTitle=savedGame.m.saved.slice()
const titles=[v36,v37,current].map(read=>boot(read,savedTitle))
const [oldTitle,previousTitle,newTitle]=titles
assert(oldTitle.m.saved[13],'title music enabled')
for(let i=0;i<480;i++){
 assert.deepEqual(newTitle.m.ay,oldTitle.m.ay,'title music at frame '+i)
 assert.deepEqual(illustration(newTitle.m.screen),illustration(oldTitle.m.screen))
 assert.deepEqual(newTitle.m.ay,previousTitle.m.ay,'v37 title music')
 assert.deepEqual(newTitle.m.saved,previousTitle.m.saved,'v37 player record')
 // Only the white centre of the moving shine over BLUFF changes to cyan.
 const expected=previousTitle.m.screen.slice()
 for(let cell=6144;cell<6240;cell++){
  if(expected[cell]===71&&newTitle.m.screen[cell]===69){
   assert(cell%32>=16&&cell%32<29)
   assert(i%400<80)
   expected[cell]=69
  }
 }
 assert.deepEqual(newTitle.m.screen,expected,'v37 title frame '+i)
 for(const game of titles)game.m.frame()
}
for(const game of titles){
 assert.deepEqual(playerData(game.m.saved),playerData(savedTitle))
 game.wait('S',5);game.wait('T',8);game.wait('Y',1)
}
assert.deepEqual(illustration(newTitle.m.screen),illustration(oldTitle.m.screen))
assert.deepEqual(playerData(newTitle.m.saved),playerData(oldTitle.m.saved))
console.log('Title artwork, music, profile and return match v36 and v37. Startup frames',...titles.map(g=>g.frames[0]))
// Keep a genuine v30 profile. Start music through Setup on both
// tapes and compare every sounding register over the three rags.
const legacy30=boot(v30)
legacy30.wait(' ',2);legacy30.wait('F',9)
const save30=legacy30.m.saved.slice()
const players=[v30,current].map(read=>{
 const {m,wait}=boot(read,save30)
 assert.deepEqual(playerData(m.saved),playerData(save30),'equivalent music settings')
 wait('S',5)
 if(read===current){wait('A',51);wait('2',51);wait('\r',5)}
 m.key('Q',true);m.frame();m.key('Q',false)
 return m
})
for(let i=0;i<10368;i++){
 for(const m of players)m.frame()
 // A silent channel can retain its last unused period.
 for(const reg of [7,8,9,10])assert.equal(players[0].ay[reg],players[1].ay[reg])
 for(let j=0;j<6;j++)if(players[0].ay[8+(j>>1)])assert.equal(players[0].ay[j],players[1].ay[j])
}
console.log('v30 profile and 10,368 frames of the original playlist match')
// v36 onwards share all 179 bytes, including the 38-byte Saved game.
// Only reduce to shared personal fields when comparing older tapes.
const comparisonSave=(read,m)=>modern(read)?m.saved.slice():playerData(m.saved)
// The two comparisons start with different tapes but share the later releases.
const sharedReleases={result29:v29,result30:v30,result31:v31,result32:v32,result33:v33,result34:v34,result36:v36,result37:v37,now:current}
function comparisonPlayers(first,prepare){
 const players=Object.entries({...first,...sharedReleases}).map(([name,read])=>[name,prepare(read)])
 return (...args)=>Object.fromEntries(players.map(([name,play])=>[name,play(...args)]))
}
const releases=comparisonPlayers({result27:v27},read=>{
 const bytes=read(gameTape),s=JSON.parse(read('tools/symbols.json'))
 return (deal,key,theme,stacks)=>{
  const {m,wait,frames}=boot(read,withAwards,bytes)
  m.saved[single(read)?saveOffsets.theme:428]=theme
  replayDeal(m,[1,2,3,4])
  wait(' ',2)
  const opening=m.screen.slice()
  stageRiverCall(m,s,deal,stacks)
  const images=[],io=m.writePort.bind(m)
  m.writePort=(p,v)=>{
   const before=m.ula
   io(p,v)
   if(before!==m.ula&&m.ula===5)images.push(m.screen.slice())
  }
  const memory=m.readMemory.bind(m)
  if(key==='F')m.readMemory=a=>{
   assert(a!==s.h+2&&a!==s.h+3,'fold read a hidden card')
   return memory(a)
  }
  wait(key,9)
  const chips=[0,2].map(n=>memory(s.stack+n)+256*memory(s.stack+n+1))
  return {opening,ticks:frames.at(-1),images,chips,profile:comparisonSave(read,m)}
 }
})
for(const [name,hand,extra,theme=0,key='C',stacks=[1800,1800]] of [
 ['ordinary win','As Ah Kc Kd Ac 7s 2d 9d 3h',0],
 ['full house','As Ah Kc Kd Ac 7s 7d 9d 3h',0],
 ['fold with royal','Ac Kc As Ad Qc Jc Tc Ah 3s',0,0,'F'],
 ['split royal','7h 2h 9d 8s Tc Jc Qc Kc Ac',0],
 ['split quads','As 2h Ad 8s Tc Th Ts Td 4c',0],
 ['CPU quads','Kc Kd As Ah Ac 7s 2d 9d Ad',0],
 ['losing quads','7h 7s 9c 8c 7c 6c 5c 7d 2s',0],
 ['losing straight flush','9c 6d Ac 2d Tc Jc Qc Kc 3s',0],
 ['quads','As Ah Kc Kd Ac 7s 2d 9d Ad',4,1],
 ['quads on board','As 2h Kd 8s Tc Th Ts Td 4c',4,2],
 ['straight flush','9c 8c 7h 7s 7c 6c 5c 7d 2s',5,3],
 ['royal flush','Ac 2d 9c 6d Tc Jc Qc Kc 3s',5,4,'C',[0,0]]
]){
 const deal=parseCards(hand)
 const {result27,result29,result30,result31,result32,result33,result34,result36,result37,now}=releases(deal,key,theme,stacks)
 priorCaption(now.opening,result37.opening,23,7,17)
 priorCaption(now.images.at(-1),result37.images.at(-1),23,7,17)
 assert.deepEqual(now,result37,name+' v37 deal, payout, pictures, timing and player data')
 assert.deepEqual(now,result36,name+' v36 deal, payout, pictures, timing and player data')
 assert.equal(now.profile.length,179)
 now.profile=playerData(now.profile)
 assert.deepEqual(now,result34,name+' v34 deal, payout, pictures, timing and player data')
 assert.deepEqual(now,result33,name+' v33 deal, payout, pictures, timing and player data')
 assert.deepEqual(now,result32,name+' v32 deal, payout, pictures, timing and player data')
 assert.deepEqual(now,result31,name+' v31 deal, payout, pictures, timing and profile')
 assert.deepEqual(now,result30,name+' v30 deal, payout, pictures, timing and profile')
 assert.deepEqual(now,result29,name+' v29 deal, payout, pictures, timing and profile')
 const added=now.ticks-result27.ticks
 console.log(name,'frames v27 and current',result27.ticks,now.ticks,'added',added)
 assert.deepEqual(now.chips,result27.chips,name)
 assert.deepEqual(now.profile,result27.profile,name)
 assert.equal(now.images.length,result27.images.length+extra,name)
 if(extra){
  assert(added>=40&&added<=80,name)
  // The last nine swaps show the pot, seven chip positions and the prompt.
  now.images.splice(result27.images.length-9,extra)
 }else assert.equal(added,0,name)
 for(const [i,image] of result27.images.entries())assert(image.every((b,j)=>now.images[i][j]===b),name+' frame '+i)
}
// Start from the same v28 profile. The winning hand, saved result and
// picture after the presentation must match the original tape exactly.
const v28=release('v28')
const priorProfile=boot(v28,withAwards).m.saved.slice()
const finals=comparisonPlayers({result28:v28},read=>{
 const bytes=read(gameTape),symbols=JSON.parse(read('tools/symbols.json'))
 return (id,win,results)=>{
  const profile=priorProfile.slice()
  if(results){
   profile.set(results,430)
   // The old game rebuilt award flags from season history at startup.
   // Seed the same completed fixtures and awards on every tape.
   profile.set(boot(v28,profile).m.saved.slice(470,474),470)
  }
  const {m,wait,frames}=boot(read,profile,bytes)
  const restored=comparisonSave(read,m)
  wait('G',21);wait(id,results?43:22)
  replayDeal(m,lastRound.seed)
  wait('\r',id==='6'?26:33)
  stageMatchPoint(m,symbols,win)
  wait('C',results?48:30)
  const paid=m.screen.slice()
  const images=presentation(m,()=>wait(' ',results?46:id==='1'&&win?25:24))
  return {restored,paid,save:comparisonSave(read,m),result:m.screen.slice(),images,ticks:frames.at(-1)}
 }
})
for(const [name,id,win,celebrates,results] of [
 ['challenge won','6',true,true],['challenge lost','6',false,false],
 ['round one','1',true,false],['elimination','1',false,false],
 ['League title','9',false,true,lastRound.sole],
 ['shared title','9',false,true,lastRound.shared],
 ['CPU title','9',true,false,lastRound.cpuOnly]
]){
 const {result28,result29,result30,result31,result32,result33,result34,result36,result37,now}=finals(id,win,results)
 priorCaption(now.paid,result37.paid,23,7,17)
 if(results)priorCaption(now.result,result37.result,22,1,30)
 else if(name!=='round one')priorCaption(now.result,result37.result,22,11,10)
 assert.deepEqual(now,result37,name+' v37 presentation and result')
 // A pre-rendered heading can expose the final menu one frame sooner.
 // Compare all animation timestamps and the complete result separately.
 const saved=result36.ticks-now.ticks
 console.log(name,'frames saved drawing the result',saved)
 assert(saved>=0&&saved<=1)
 now.ticks+=saved
 assert.deepEqual(now,result36,name+' v36 presentation and result')
 assert.equal(now.save.length,179)
 now.save=playerData(now.save)
 now.restored=playerData(now.restored)
 if(name==='round one'){
  // T now leaves the run at the title without forfeiting the next round.
  const pos=raster(96,176)
  assert.notDeepEqual(now.result,result34.result)
  for(let y=0;y<8;y++)now.result.set(result34.result.slice(pos+256*y,pos+256*y+8),pos+256*y)
  now.result.set(result34.result.slice(6144+22*32+12,6144+22*32+20),6144+22*32+12)
 }
 assert.deepEqual(now,result34,name+' v34 presentation and result')
 assert.deepEqual(now,result33,name+' v33 presentation and result')
 assert.deepEqual(now,result32,name+' v32 presentation and result')
 assert.deepEqual(now,result31,name+' v31 presentation and result')
 for(const before of [result29,result30]){
  // The shorter first copy can reveal the cup one frame earlier.
  // Every picture and all intervals from that point must still match.
  const gain=before.ticks-now.ticks
  console.log(name,'frames saved before presentation',gain)
  assert(gain===0||celebrates&&gain===1,name)
  assert.deepEqual({...now,ticks:now.ticks+gain,images:now.images.map(({ticks,screen})=>({ticks:ticks+gain,screen}))},before,name)
 }
 for(const key of ['restored','paid','save','result'])assert.deepEqual(now[key],result28[key],name+' '+key)
 assert.equal(result28.images.length,0)
 assert.equal(now.images.length>0,celebrates,name)
 console.log(name,'frames v28 and current',result28.ticks,now.ticks)
 if(!celebrates)assert.equal(now.ticks,result28.ticks,name)
}
function run(read,benchmark=false){
 const s=JSON.parse(read('tools/symbols.json'))
 const {m,r,wait,frames}=boot(read)
 const screens=[sharedTitle(read===prior?correctedTitle(m.screen):m.screen)]
 for(const [k,mode] of [['S',5],['T',8],['Y',1],['G',21],['1',22],['\r',33],['S',23],['T',8],['Y',1],[' ',2]]){
  if(modern(read)&&frames.length===9){
   wait(k,56)
  }else if(modern(read)&&frames.length===10){
   wait(' ',57);wait('N',8);wait('Y',2)
   continue
  }else wait(k,mode)
  if([5,1,21,22].includes(mode)){
   const image=mode===1&&read===prior?correctedTitle(m.screen):m.screen.slice()
   if(mode===1&&frames.length===10){
    for(let y=168;y<176;y++)image.fill(0,raster(64,y),raster(192,y))
    image.fill(0,6144+21*32+8,6144+21*32+24)
   }
   // Setup now has a line-up arrow and keeps the character names
   // and style in separate colour rows. Table and Timer use row 10.
   // The Modes caption includes 9 League.
   if(mode===5||mode===21){
    for(const [x,y,w] of mode===21?[[8,20,16],[8,22,17]]:[[30,5,1],[8,6,5],[8,7,5],[23,6,7],[23,7,7],[23,8,7],[2,10,13],[17,10,11]]){
     const base=(y&24)*256+(y&7)*32+x
     for(let j=base;j<base+2048;j+=256)image.fill(0,j,j+w)
     image.fill(0,6144+y*32+x,6144+y*32+x+w)
    }
   }
   screens.push(mode===5?sharedSetup(image):mode===1?sharedTitle(image):image)
  }
 }
 const times={},moves=[],openings=[]
 const put=(addr,...data)=>data.forEach((b,i)=>m.writeMemory(addr+i,b))
 const word=a=>m.readMemory(a)+256*m.readMemory(a+1)
 // Measure from the same raster phase. Disable interrupts for individual
 // routines. The full keyboard sequence above keeps interrupts enabled.
 function call(target,bank,offset=0){
  m.writePort(0x7ffd,24+bank)
  r.iff1=r.iff2=r.halted=0;r.a=r.l=0;r.sp=0xbff0;r.pc=target
  m.cpu.pushWord(0x3fff)
  m.tStateCount=offset
  let elapsed=-offset
  while(r.pc!==0x3fff){
   m.cpu.step()
   if(m.tStateCount>=FRAME){m.tStateCount-=FRAME;elapsed+=FRAME}
   if(elapsed>9000000||r.sp<0xbe00)throw Error('Time or stack exceeded')
  }
  return elapsed+m.tStateCount
 }
 function record(key,cycles){(times[key]??=[]).push(cycles)}
 function decision(i,skill,opponent,stage,button,a,b,bets){
  call(s.resetLine,1)
  put(s.lib+12,skill);put(s.lib+(single(read)?saveOffsets.opponent:21),opponent)
  put(s.h+2,a,b);put(s.street,stage?stage+2:0)
  put(s.stage,stage);put(s.actor,1);put(s.btn,button)
  for(const [key,value] of Object.entries({blind:20,ceiling:2000,...bets})){
   put(s[key],value&255,value>>8)
  }
  put(s.raises,0);put(0x5b06,i+1,2,3,4)
  return call(s.strategy,6)
 }
 if(benchmark){
  // One deterministic deal per class. Compare raw estimates before
  // deliberate personality and difficulty adjustments.
  const data=JSON.parse(fs.readFileSync('build/preflop.json'))
  const results=[]
  for(let skill=0;skill<3;skill++){
   const errors=[],duration=[]
   for(let i=0;i<169;i++){
    const a=Math.floor(i/13),b=i%13+(i%13>=a?13:0)
    duration.push(decision(i,skill,i%8,0,1,a,b,{pot:30,price:10,high:20,minimum:40}))
    const eq=skill===2?m.readMemory(s.rangeEq):read===current?m.readMemory(s.opening+2):
     Math.round((word(s.successful)*100+word(s.split)*50)/word(s.tries))
    const {wins,ties,total}=data[i]
    errors.push(Math.abs(eq-(wins+ties/2)*100/total))
   }
   const average=a=>a.reduce((x,y)=>x+y)/a.length
   results.push({skill,meanError:average(errors),maxError:Math.max(...errors),ms:average(duration)*20/FRAME})
  }
  return results
 }
 for(let i=0;i<40;i++){
  record('background',call(0x605e,6,Math.round(i*FRAME/40)))
  if(!i)screens.push(sharedHeader(m.banks[5].subarray(0,6912)))
 }
 let seed=4001
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=0;i<500;i++){
  for(let j=0;j<9;j++){
   const k=j+random(52-j)
   ;[deck[j],deck[k]]=[deck[k],deck[j]]
  }
  put(s.h,...deck.slice(0,2));put(s.board,...deck.slice(2,7));put(s.trial,...deck.slice(0,9))
  for(const n of [5,6,7]){
   put(s.street,n-2)
   record('score'+n,call(s.score,6))
   assert.equal(r.de,best(deck.slice(0,n)))
  }
  record('compare',call(s.compare,7))
  const a=best(deck.slice(0,7)),b=best(deck.slice(2,9))
  assert.equal(r.a,a===b?2:a<b?1:0)
  if(i>=48)continue
  // One random hand on each street at each skill and opponent.
  const skill=i%3,opponent=Math.floor(i/3)%4,stage=Math.floor(i/12)
  const duration=decision(i,skill,opponent,stage,0,deck[0],deck[1],{pot:120,price:0,high:0,minimum:20})
  record((stage?'strategy':'opening')+skill,duration)
  assert.equal(word(s.tries),stage||read===prior?[32,96,192][skill]:0)
  if(!stage){
   assert([67,82].includes(r.a))
   openings.push([r.a,r.a===82?word(s.desired):0])
   if(r.a===82)assert(word(s.desired)>=20&&word(s.desired)<=2000)
   continue
  }
  moves.push([r.a,r.a===82?word(s.desired):0,word(s.successful),word(s.split),
   skill===2?m.readMemory(s.rangeEq):0])
 }
 return {screens,frames,times,moves,openings}
}
const old=run(prior),baseline=run(v34),now=run(current),recent=run(v36),lastRelease=run(v37)
assert.deepEqual(now,lastRelease,'v37 screens, decisions, timing and openings')
for(const k of ['screens','moves','openings'])assert.deepEqual(now[k],recent[k],'v36 '+k)
assert.deepEqual(now.moves,baseline.moves)
assert.deepEqual(now.openings,baseline.openings)
assert.deepEqual(now.screens,baseline.screens)
console.log('v34 and current match for all 48 decisions and shared menu areas')
assert.deepEqual(now.screens,old.screens)
assert.deepEqual(now.moves,old.moves)
console.log('Matching pictures, menus and 36 postflop decisions and simulations. 12 legal opening decisions.')
console.log('Frames for boot, S T Y G 1 Enter S T Y Space',old.frames,now.frames)
assert(now.frames.slice(0,9).every((n,i)=>n<=old.frames[i]))
const mean=a=>Math.round(a.reduce((x,y)=>x+y)/a.length)
for(const [key,a] of Object.entries(now.times)){
 const b=old.times[key]
 console.log(key,a.length,'samples, mean Z80 T-states',mean(b),'to',mean(a))
 assert(a.every((n,i)=>n<=b[i]),key+' slowdown')
}
if(process.argv[2]==='--openings'){
 const v20=run(release('v20'),true)
 const v21=run(current,true)
 console.log('v20',v20,'v21',v21)
 for(const x of v21){
  assert(x.maxError<=0.5)
  assert(x.ms<v20[x.skill].ms)
 }
}
