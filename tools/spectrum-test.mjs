// Shared checks against the running Spectrum. Each test can boot a
// new machine while retaining the same keyboard and screen helpers.
import assert from 'node:assert/strict'
import {faces} from './tiles.js'
import {best} from './kev.js'
import {createHash} from 'node:crypto'

export const gameTape='dist/8BitBluff.tap'

// Approved gold chip crop B from Issue #1, independent of the artwork file.
export function checkTrim(screen){
 assert.equal(screenHash(screen,136,8),'ed09de6dad069b0220b84632f0853c48c2f82f9942ebbb8289ee1607398fcc7d')
}

// Hash displayed RGB pixels in scan order, independent of how the TAP packs its art.
export function screenHash(screen,width,height){
 const hash=createHash('sha256')
 const line=Buffer.alloc(width*3)
 for(let y=0;y<height;y++){
  for(let x=0;x<width;x++){
   const a=screen[6144+(y>>3)*32+(x>>3)]
   const c=screen[raster(x,y)]&(128>>(x&7))?a:a>>3
   const v=a&64?255:205
   line[3*x]=c&2?v:0;line[3*x+1]=c&4?v:0;line[3*x+2]=c&1?v:0
  }
  hash.update(line)
 }
 return hash.digest('hex')
}

// Published single-player save offsets and milestones, independent of the linker.
export const saveOffsets={opponent:20,theme:21,record:22,reads:99,events:107,timer:123,season:124,earned:134,track:138,game:139,end:177}
const record=saveOffsets.record
export const playerFields={
 played:record+7,won:record+9,matches:record+19,matchWins:record+21,streak:record+23,run:record+25,
 raised:record+41,entered:record+43,portrait:record+49
}
const first=saveOffsets.earned
export const awards={hands:first,milestones:first+1,rivals:first+2,events:first+3}
export const comeback=16,allRivals=32,allEvents=64,leagueTitle=128

// Eight completed rounds on Regular with no seat rotation.
// Use the same shuffle for the last match and the three CPU fixtures.
export const lastRound={
 sole:[8,2,0,172,232,113,118],
 shared:[8,2,0,55,149,255,208],
 cpuOnly:[8,2,0,221,77,192,235],
 seed:[1,2,3,4]
}

export function parseCards(hand){
 return hand.split(' ').map(([rank,suit])=>'23456789TJQKA'.indexOf(rank)+13*'shcd'.indexOf(suit))
}

// Put a 4,000-chip match one call from payout. The tape scores the
// opponent, settles the pot and updates the player's record.
export function stageRiverCall(m,s,list,afterCall=[0,0]){
 const write=(a,...bytes)=>bytes.forEach((v,i)=>m.writeMemory(a+i,v))
 const put=(a,n)=>write(a,n&255,n>>8)
 const board=list.slice(4)
 const human=best([...list.slice(0,2),...board])
 write(s.h,...list.slice(0,4));write(s.board,...board)
 write(s.street,5);write(s.stage,3);write(s.visibleBoard,5);write(s.left,43)
 put(s.myscore,human)
 put(s.stack,afterCall[0]+10);put(s.stack+2,afterCall[1])
 put(s.current,0);put(s.current+2,10);put(s.pot,3990-afterCall[0]-afterCall[1])
 for(const a of [s.price,s.high,s.minimum,s.ceiling])put(a,10)
 write(s.acted,1)
}
export function stageMatchPoint(m,s,win){
 const holes=win?[12,25,37,50]:[37,50,12,25] // aces versus kings
 stageRiverCall(m,s,[...holes,0,15,43,32,47])
}

// Win Chip and a Chair without ever wagering more than either player
// owns. After a CPU fold, deal again. Let the native game pay every pot.
export function winChipAndChair(m,s){
 const {hit}=controls(()=>m)
 const word=a=>m.readMemory(a)+256*m.readMemory(a+1)
 const next=[31,33,34,35]
 for(let i=0;i<20;i++){
  if(m.readMemory(0x5b13)!==31){
   const chips=word(s.stack)+word(s.current)
   const matched=Math.min(chips,4000-chips)
   stageRiverCall(m,s,[12,25,37,50,0,15,43,32,47],[chips-matched,4000-chips-matched])
   hit('C',chips>=2000?30:31)
   assert.equal(word(s.stack),chips+matched)
   if(chips>=2000)return
  }
  hit(' ',next)
 }
 assert.fail('Chip and a Chair did not finish')
}

// First free-play deal in v30 after 65 frames. The CPU checks to the flop.
export const checkedFlop=[114,213,206,127]

// The Z80 refresh register mixes instruction timing into each shuffle.
// Replay a known deal at the first random draw, after that mixing.
export function replayDeal(m,seed){
 const memory=m.readMemory.bind(m)
 m.readMemory=a=>{
  if(a===0x6043){
   m.readMemory=memory
   m.banks[5].set(seed,0x1b06)
  }
  return memory(a)
 }
}

export const raster=(x,y)=>((y&192)<<5)|((y&7)<<8)|((y&56)<<2)|(x>>3)

// Guard the active display while the Spectrum draws on the hidden page.
export function guardDisplay(m){
 const write=m.writeMemory.bind(m)
 m.writeMemory=(a,v)=>{
  const visible=a>=0x4000&&a<0x8000&&m.ula===5||a>=0xc000&&m.page===m.ula
  if(visible&&(a&16383)<6912)assert.fail('Visible bitmap/attribute write at '+a.toString(16))
  write(a,v)
 }
 return ()=>{m.writeMemory=write}
}

// Capture complete pictures as they become visible, including the
// frames spent drawing the next one behind the displayed screen.
export function presentation(m,advance){
 const saved=m.saved.slice(),images=[]
 const io=m.writePort,frame=m.frame
 let ticks=0
 m.frame=()=>{frame.call(m);ticks++}
 m.writePort=(p,v)=>{
  const before=m.ula
  io.call(m,p,v)
  if(before!==m.ula&&m.ula===5){
   assert.equal(m.banks[5][0x1b13],0)
   images.push({screen:m.screen.slice(),ticks})
  }
 }
 try{advance()}finally{m.writePort=io;m.frame=frame}
 assert.deepEqual(m.saved,saved,'viewing the result changed the profile')
 const end=images.pop()
 assert.deepEqual(end.screen,m.screen)
 if(images.length){
  const duration=end.ticks-images[0].ticks
  assert(duration>=95&&duration<=105,'presentation lasted '+duration+' frames')
  console.log('Trophy visible for',duration,'frames')
 }
 return images
}
export function checkTrophy(images,event,caption,player='PLAYER'){
 assert(images.length>0,'missing presentation for '+event)
 for(const frame of images){
  const {label}=controls(()=>frame)
  for(const [y,text] of [[18,event],[152,caption],[168,player]]){
   const width=[...text].reduce((n,ch)=>n+faces[0][(ch.charCodeAt(0)-32)*8],0)
   label(128-(width>>1),y,text)
  }
 }
}
export function controls(current){
 function until(mode,limit=360){
  const m=current(),prompts=Array.isArray(mode)?mode:[mode]
  for(let i=0;i<=limit;i++){
   if(prompts.includes(m.readMemory(0x5b13))&&!m.readMemory(0x5b02))return i
   if(i<limit)m.frame()
  }
  assert.fail('Expected prompt '+mode+', got '+m.readMemory(0x5b13))
 }
 function hit(key,mode){
  const m=current()
  m.key(key,true);m.frame();m.key(key,false);m.frame()
  return 2+until(mode,347)
 }
 function label(x,y,value,size=0){
  const m=current(),font=faces[size]
  for(const ch of String(value)){
   const i=(ch.charCodeAt(0)-32)*8
   assert(font[i])
   for(let dy=0;dy<7-size*2;dy++)for(let dx=0;dx<font[i];dx++){
    const bit=m.screen[raster(x+dx,y+dy)]&(128>>((x+dx)&7))
    if(!!bit!==!!(font[i+dy+1]&(128>>dx)))assert.fail(value+' at '+(x+dx)+','+(y+dy))
   }
   x+=font[i]
  }
 }
 return {hit,until,label}
}
