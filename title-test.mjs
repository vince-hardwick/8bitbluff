import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Spectrum} from './src/machine.js'
import {gameTape,checkTrim,controls,guardDisplay,raster,screenHash} from './tools/spectrum-test.mjs'
import {faces} from './tools/tiles.js'

const tape=fs.readFileSync(gameTape)
let m=new Spectrum(tape)
const {label,until,hit}=controls(()=>m)
const width=text=>[...text].reduce((w,c)=>w+faces[0][(c.charCodeAt(0)-32)*8],0)
function footer(text){
 label((257-width(text))>>1,168,text)
}
footer('LOADING')
const goldTrim='11f1578d201c2023f16e3f908a1efa757c2dfd8d3a6f90c76c906fb9f00be552'
assert.equal(screenHash(m.screen,256,40),goldTrim,'loading logo A')
const progress=()=>Array.from(m.screen.slice(6144+23*32+7,6144+23*32+25))
const steps=[progress()]
// Fast loading can finish several blocks in one frame. Inspect the
// picture between reads, exactly as a standard-speed player would see it.
const load=m.loadBytes.bind(m)
m.loadBytes=()=>{footer('LOADING');steps.push(progress());load()}
for(let i=0;i<10&&m.block<m.tape.length;i++)m.frame()
steps.push(progress())
assert.equal(steps.length,10)
for(const [i,strip] of steps.entries()){
 assert.deepEqual(strip,Array(2*i).fill(70).concat(Array(18-2*i).fill(5)))
}
until(1)
footer('  SPACE   DEAL  ')
console.log('Loading strip follows CODE and eight bank blocks, then controls appear')

const still=m.screen.slice()
assert.equal(screenHash(still,256,40),goldTrim,'title logo A')
const profile=m.saved.slice()
guardDisplay(m)
const step=n=>{while(n--)m.frame()}
const sweep=[]
// Each occupied letter cell must show an uninterrupted six-frame sweep.
// Counting gold edges alone missed the white-on-white gap in BLUFF.
const letters=new Map()
for(let i=0;i<96;i++){
 const x=i%32,y=(i>>5)*8
 if(x>=3&&x<=28&&Array.from({length:8},(_,dy)=>still[raster(x*8,y+dy)]).some(Boolean))
  letters.set(i,[])
}
for(let t=0;t<80;t++){
 const gold=[]
 assert.deepEqual(m.screen.subarray(0,6144),still.subarray(0,6144))
 assert.deepEqual(m.screen.subarray(6240),still.subarray(6240))
 for(let i=0;i<96;i++){
  const colour=m.screen[6144+i]
  if(colour!==still[6144+i]){
   assert(colour===70||colour===71||colour===69)
   letters.get(i)?.push([t,colour])
   if(colour===70)gold.push(i%32)
  }
 }
 assert(gold.length<=9,'keep the shine narrow')
 if(gold.length)sweep.push(...gold)
 step(1)
}
for(const [i,frames] of letters){
 const centre=still[6144+i]===71?69:71
 const start=frames[0]?.[0]
 assert.deepEqual(frames,[70,70,centre,centre,70,70].map((ink,j)=>[start+j,ink]),
  'unbroken six-frame shine at column '+i%32+', row '+(i>>5))
}
assert.equal(new Set(sweep).size,26,'gold shine crosses the lettering between the gold chips')
assert.equal(sweep[0],3);assert.equal(sweep.at(-1),28)
assert.deepEqual(m.screen,still)
console.log('Title shine travels across the lettering and restores it')

// Only the top of each stack can change. Each spark must grow,
// contract and disappear before the next one appears.
const chips=[[20,17],[24,16],[29,17]]
const glints=chips.map(()=>[])
const regions=new Map()
for(const [i,[x,y]] of chips.entries()){
 regions.set(6144+y*32+x,i)
 for(let row=0;row<8;row++)regions.set(raster(8*x,8*y+row),i)
}
const order=[]
for(let t=80;t<150;t++){
 const changed=new Set()
 const image=m.screen
 if(t===88)assert.equal(image[6144+17*32+20],71,'white star on the blue stack')
 for(let p=0;p<6912;p++)if(image[p]!==still[p])changed.add(regions.get(p))
 if(changed.size){
  assert.equal(changed.size,1)
  const [id]=changed
  assert.notEqual(id,undefined)
  if(order.at(-1)!==id)order.push(id)
  const [x,y]=chips[id]
  const centre=image[raster(8*x,8*y+3)]
  assert(centre&16,'star has a bright centre')
  if(id===1)assert(image[raster(8*x,8*y+2)]&1,'preserve the outer edge of the gold chip')
  glints[id].push(Array.from({length:8},(_,i)=>image[raster(8*x,8*y+i)]).join(','))
 }
 step(1)
}
assert.deepEqual(order,[0,1,2])
for(const poses of glints){
 assert(new Set(poses).size>=4)
 assert.deepEqual(poses,[...poses].reverse())
}
for(let t=150;t<400;t++){assert.deepEqual(m.screen,still);step(1)}
step(32)
assert.notDeepEqual(m.screen,still,'repeat after five seconds at rest')
assert.deepEqual(m.saved,profile)
console.log('Three chip glints, original still picture and repeat passed')

const highlight=m.screen.slice()
hit('S',5);hit('T',8);hit('Y',1)
assert.deepEqual(m.screen,still)
step(32)
assert.deepEqual(m.screen,highlight,'the sweep restarts on return')
assert.deepEqual(m.saved,profile)
for(const [time,k,panel] of [[15,'S',5],[32,'L',10],[49,'D',52],[88,'H',20],[111,'G',21],[132,' ',2],[320,'\r',2]]){
 m=new Spectrum(tape)
 until(1);step(time)
 m.key(k,true);m.frame();m.key(k,false)
 assert.equal(m.banks[5][0x1b13],0,'immediate response to '+k)
 until(panel)
 checkTrim(m.screen)
}
for(const [key,panel,heading] of [
 ['G',39,'MATCH STATS'],[' ',2],['L',7,'PLAYER'],
 ['A',49,'ACHIEVEMENTS'],['T',50,'TROPHY CABINET']
]){
 hit(key,panel)
 checkTrim(m.screen)
 if(heading)label(248-width(heading),0,heading)
}
console.log('All seven title keys respond immediately, returning restarts the shine')

// Unrelated keys on successive scans must not skip the chip restoration.
m=new Spectrum(tape)
until(1);step(96)
for(const k of 'ABC'){
 m.key(k,true);step(1);m.key(k,false)
}
step(66)
assert.deepEqual(m.screen,still,'ignored keys left a chip glint visible')
console.log('Interrupted chip restoration passed')
