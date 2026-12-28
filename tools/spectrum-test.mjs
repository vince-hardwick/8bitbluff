// Shared checks against the running Spectrum. Each test can boot a
// new machine while retaining the same keyboard and screen helpers.
import assert from 'node:assert/strict'
import {faces} from './tiles.js'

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
