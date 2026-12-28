// Original 32-pixel awards. Each group of eight shares a silhouette.
// A Spectrum tile carries one ink, black paper and eight bitmap rows.
import {writeFileSync} from 'node:fs'
import {faces,addr,write} from './tiles.js'

import {header as brand} from './branding.mjs'
writeFileSync('build/brand.h','static const u8 header[]={'+brand.flat(2).join(',')+'};\n')

const symbols={
 chips:[124,130,198,186,254,198,186,254,124],
 cards:[120,72,79,121,89,89,105,15,0],
 all:[16,56,124,254,56,56,0,254,254],
 heart:[108,254,254,254,124,56,16,0,0],
 house:[16,56,124,254,124,108,108,108,0],
 bolt:[30,60,120,254,28,56,48,96,64],
 crown:[16,146,214,254,254,124,0,124,0],
 star:[16,16,56,254,124,56,108,68,0],
 rise:[6,15,30,60,120,240,112,48,16],
 swords:[129,195,102,60,24,90,36,90,129],
 flag:[254,254,198,198,248,128,128,128,128],
 cup:[255,189,189,126,60,24,24,60,126],
 eye:[0,60,102,219,219,102,60,0,0],
 diamond:[16,56,124,254,254,124,56,16,0],
 spade:[16,56,124,254,254,214,16,56,0],
 target:[60,66,153,165,165,153,66,60,0]
}
const marks=[
 ['chips','cards','all','heart','house','4','bolt','crown'],
 ['3','5','star','E','rise','swords','flag','cup'],
 ['RE','AC','RU','DU','PE','SP','TE','IV'],
 ['crown','E','chips','bolt','rise','eye','diamond','spade']
]
const gold=70,silver=71,cyan=69,green=68,pink=67,red=66
const enamel=[cyan,red,green,pink,red,cyan,silver,pink]
const metal=[gold,silver,cyan,gold,silver,gold,gold,gold]
const bytes=[],addresses=[]
// The same pixel patterns recur with different inks on the awards.
// Keep the shelf and caption tiles ready to draw at their normal speed.
const patterns=new Map()
let packing=true
function sprite(name,w,h,cell){
 if(name)addresses.push('#define '+name+' 0x'+(0xc000+bytes.length).toString(16))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [attr,...rows]=cell(x,y)
  if(rows.length!==8||rows.some(b=>b<0||b>255))throw Error('Bad tile in '+name)
  if(packing){
   const key=rows.join(',')
   if(!patterns.has(key))patterns.set(key,patterns.size)
   bytes.push(attr,patterns.get(key))
  }else bytes.push(attr,...rows)
 }
}
function stamp(label){
 if(symbols[label])return symbols[label].map(row=>row<<2)
 // A single monogram or the first two letters of a rival's name.
 const rows=Array(9).fill(0)
 let left=label.length===1?3:0
 for(const c of label){
  const i=(c.charCodeAt(0)-32)*8
  for(let j=0;j<7;j++)rows[j+1]|=(faces[0][i+j+1]<<4)>>left
  left+=6
 }
 return rows
}

// Work from the vertical centreline outwards. 0 is outside, 1 is
// engraved detail and 2 is polished metal. Locked shapes hide the detail.
function surface(page,d,y){
 if(page===0){ // suspended medal with folded ribbons
  const r=Math.hypot(d,y-18)
  if(r<=12.6)return r>11&&r<12||r>8.5&&r<9.5?1:2
  const v=d+y*0.58
  if(y<10&&v>2&&v<12)return v<4||v>10?2:1+(v<8)
 }else if(page===1){ // winged, stepped star
  const s=d+Math.abs(y-15.5)
  if(s<=15.5)return s===14||s===11?1:2
  if(d>=9&&y>=5&&y<=23&&d<=16-Math.floor((y-5)/3))return y%4===0?1:2
  if(d<=7&&y>21&&y<=29-Math.abs(d-4))return d>6?1:2
 }else if(page===2){ // heraldic shield, rolled lip and tapered point
  const w=[14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,13,13,13,12,12,11,10,9,8,7,5,3,1,0,0][y]
  const top=d>9?2:d>5?3:d>2?2:1
  if(y>=top&&d<w)return y===top+2||w-d===2.5||y===7||y===23?1:2
 }else{ // cup, open handles, fluted stem and plinth
  if(y<2)return 0
  if(y<=4&&d<12)return 2
  if(y>=5&&y<=16&&d>=9){
   const edge=[15,16,16,16,16,16,15,15,14,13,12,10][y-5]
   if(d<edge&&(y===5||d>=edge-2))return 2
  }
  if(y<=20){
   const w=y<=13?10:[10,10,9,9,8,7,5][y-14]
   if(d<w)return y===5||y===18||w-d===1.5?1:2
  }else if(y<26&&d<(y===21||y===25?4:2))return 2
  else if(y>=26&&y<=30&&d<(y<28?7:10))return y===28?1:2
 }
 return 0
}
function award(page,index,locked){
 const emblem=stamp(marks[page][index])
 const centre=[18,15,15,11][page]
 const accent=enamel[index],rim=page===2?gold:metal[index]
 const padlock=[60,102,66,66,255,255,231,231,255,255]
 sprite(locked?(page===0?'SHADOWS':''):(page+index===0?'PRIZES':''),4,4,(col,row)=>{
  const inner=col===1||col===2
  const inks=[
   [accent,rim,rim,gold],
   [gold,inner?rim:accent,inner?rim:accent,accent],
   [rim,inner?accent:rim,inner?accent:rim,rim],
   [rim,inner?accent:rim,rim,silver]
  ][page]
  const tile=[locked?65:inks[row]]
  for(let j=0;j<8;j++){
   const y=row*8+j
   let b=0
   for(let k=0;k<8;k++){
    const x=col*8+k,d=Math.abs(x-15.5),p=surface(page,d,y)
    const inMark=Math.abs(y-centre)<=4&&x>=10&&x<=21
    const lit=locked?p&&!(x>=12&&x<20&&(padlock[y-centre+5]&(128>>(x-12)))):
     inMark?p&&!(emblem[y-centre+4]&(2048>>(x-10))):p===2
    if(lit)b|=128>>k
   }
   tile.push(b)
  }
  return tile
 })
}
for(let page=0;page<4;page++)for(let i=0;i<8;i++)award(page,i,false)
for(let page=0;page<4;page++)award(page,0,true)

packing=false
if(patterns.size>256)throw Error('Too many award tiles')
addresses.push('#define PATTERNS 0x'+(0xc000+bytes.length).toString(16))
for(const key of patterns.keys())bytes.push(...key.split(',').map(Number))

// Each 64-pixel bay has one shelf with a brass nameplate. The current
// selection has turquoise corner brackets, independent of the award ink.
for(const selected of [false,true]){
 sprite(selected?'LIT_SHELF':'SHELF',8,1,x=>{
  if(x===0||x===7)return [6,255,255,0,238,68,0,0,0]
  if(x===1||x===6)return [6,255,0,255,17,68,0,0,0]
  const edge=x===2||x===5
  return [selected?cyan:gold,...(edge?[255,255,255,189,255,255,255,0]:[0,0,0,0,0,0,0,0])]
 })
}
for(const side of [0,1]){
 sprite(side?'RIGHT_EDGE':'LEFT_EDGE',1,4,(_,y)=>{
  const edge=[255,255,192,128,128,128,0,0]
  const rows=y===0?edge:y===3?edge.toReversed():[0,128,192,240,240,192,128,0]
  return [cyan,...rows.map(v=>side?parseInt(v.toString(2).padStart(8,'0').split('').reverse().join(''),2):v)]
 })
}
// Drawing static captions letter by letter costs extra display cycles
// in odd RAM banks. Store each strip as a row of opaque Spectrum tiles.
const width=s=>[...s].reduce((n,c)=>n+faces[0][(c.charCodeAt(0)-32)*8],0)
function strip(name,line,start){
 sprite(name,32-start,1,x=>[line[6144+x+start],...Array.from({length:8},(_,y)=>line[addr(x+start,y)])])
}
for(const [name,title] of [['LIST','ACHIEVEMENTS'],['CABINET','TROPHY CABINET']]){
 const header=Buffer.alloc(6912)
 header.fill(15,6144,6144+32)
 write(header,248-width(title),0,15,title)
 strip(name+'_HEADER',header,16)
 const footer=Buffer.alloc(6912)
 if(name==='LIST'){
  write(footer,12,1,silver,'1 PREV   2 NEXT')
  write(footer,108,1,cyan,'T TROPHIES')
 }else write(footer,12,1,silver,'1/2 PAGE   3/4 AWARD')
 write(footer,244-width('SPACE BACK'),1,gold,'SPACE BACK')
 strip(name+'_FOOTER',footer,0)
}
if(bytes.length>0x1b00)throw Error('Cabinet artwork overlaps text resources')
writeFileSync('build/cabinet.h',addresses.join('\n')+'\n')
writeFileSync('build/cabinet.bin',Buffer.from(bytes))
