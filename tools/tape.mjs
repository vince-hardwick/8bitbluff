import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {packPicture} from './pictures.js'
import {createRequire} from 'node:module'
import {writeGuide} from './guide.js'
import {faces as fonts,rankTiles,addr,write} from './tiles.js'
const {PNG}=createRequire(import.meta.url)('pngjs')
const gfx=Buffer.alloc(16384),fast=Buffer.alloc(16384)
const guideSlack=writeGuide(fast)
// Two byte lookups replace the old 13-bit tables. Every actual hand
// and every simulated deal use the same native suit-mask routine.
for(let i=0;i<256;i++){
 fast[0x1b00+i]=i.toString(2).replaceAll('0','').length
}
for(let i=0;i<16;i++){
 const top=i?1<<(31-Math.clz32(i)):0
 fast[0x1fe0+i]=top
 fast[0x1ff0+i]=top<<4
}
// For set bits i1 < ... < ik the number of combinations before this
// one in numerical mask order is sum C(ij,j). Smaller Kev values win.
// At a fixed high card i, exactly i-4 ordinary straights rank below
// any non-straight. The ace-low wheel is below all other ace highs.
const choose=(n,k)=>k===0?1:n<k?0:choose(n-1,k-1)+choose(n-1,k)
let pos=0x1c00
for(let k=1;k<=5;k++)for(let i=0;i<(k===5?13:12);i++){
 const skip=k===5?Math.max(0,i-4)+(i===12):0
 fast.writeInt16LE(skip-choose(i,k),pos);pos+=2
}
// Weakest possible kicker(s) at each principal rank for a pair,
// trips, full house, quads, and two pair before subtracting the low pair.
for(const base of [i=>6185-220*i,i=>2467-66*i,i=>322-12*i,i=>166-12*i,i=>3325-11*choose(i,2)]){
 for(let i=0;i<13;i++){fast.writeUInt16LE(base(i),pos);pos+=2}
}
const rank=fs.readFileSync('build/rank.bin')
if(pos>0x1d00||rank.length>0x2e0)throw Error('Rank code or tables overflow')
fast.set(rank,0x1d00)
// The pixel blitter, both typefaces and card art share bank 6.
const font=gfx.subarray(0x1b00,0x2300)
font.set(fonts[0])
font.set(fonts[1],512)
// The decision clock occupies one unused tile beside the blank cell.
font.set([60,66,153,137,141,129,66,60],157*8)
const type=fs.readFileSync('build/type.bin')
if(type.length>0xe240-0xe150)throw Error('Text renderer overlaps header')
gfx.set(type,0x2150)
const shapes=[
 [24,60,126,255,255,126,24,60],[0,102,255,255,126,60,24,0],
 [24,60,24,126,255,102,24,60],[24,24,60,126,126,60,24,24]
]
function double(b){
 let v=0
 for(let i=7;i>=0;i--)v=(v<<2)|((b>>i&1)*3)
 return v
}
for(let s=0;s<4;s++){
 font.set(shapes[s],(152+s)*8)
 for(let y=0;y<16;y++){
  const b=shapes[s][y>>1],w=double(b)
  const yy=y+4
  for(let x=0;x<2;x++)font[(yy<16?128+s*4+(yy>>3)*2+x:176+s*2+x)*8+(yy&7)]=x?w&255:w>>8
  font[(144+s+(y>>3)*4)*8+(y&7)]=y>=4&&y<12?shapes[s][y-4]:0
 }
}
for(let i=0;i<13;i++){
 const tile=rankTiles[i]
 font.set(tile,(189+i)*8)
 for(let y=0;y<8;y++)font[(160+i)*8+7-y]=parseInt(tile[y].toString(2).padStart(8,'0').split('').reverse().join(''),2)
}
function cell(t,x,y,a,bytes){
 t[6144+y*32+x]=a
 for(let j=0;j<8;j++)t[addr(x,y*8+j)]=bytes[j]||0
}
function sprite(index,w,h,draw){
 let p=index-0xc000
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [attr,pattern]=draw(x,y)
  gfx[p++]=attr
  for(let k=0;k<8;k++)gfx[p++]=pattern[k]||0
 }
}
const palette=(b)=>Array.from({length:8},(_,i)=>[i&2?b:0,i&4?b:0,i&1?b:0])
// Spectrum screen encoding. Choose a single shared BRIGHT and two
// colours per character square by minimising reconstruction error.
function encodeImage(im,ox,oy,iw,ih,W,H){
 const px=[]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let sum=[0,0,0],n=0
  for(let v=Math.floor(oy+y*ih/H);v<Math.floor(oy+(y+1)*ih/H);v++)
   for(let u=Math.floor(ox+x*iw/W);u<Math.floor(ox+(x+1)*iw/W);u++){
    for(let i=0;i<3;i++)sum[i]+=im.data[4*(v*im.width+u)+i]
    n++
   }
  px.push(sum.map(s=>Math.max(0,Math.min(255,(s/n-100)*1.22+100))))
 }
 return (x,y)=>{
  let cost=Infinity,best
  const pal=palette(255)
  const delta=pal.map(([r,g,b])=>Array.from({length:64},(_,i)=>{
   const p=px[(y*8+(i>>3))*W+x*8+(i&7)]
   return 1.1*(p[0]-r)**2+1.35*(p[1]-g)**2+.9*(p[2]-b)**2
  }))
  for(let a=0;a<7;a++)for(let b=a+1;b<8;b++){
   if(a!==0&&!(x>=7&&x<=9&&y>=5&&y<=8&&a===2&&b===7))continue
   let err=0,bytes=Array(8).fill(0)
   for(let i=0;i<64;i++){
    const l=delta[a][i],r=delta[b][i]
    err+=Math.min(l,r)
    if(a!==0){
     if(l>r)bytes[i>>3]|=128>>(i&7)
    }else{
     const rgb=px[(y*8+(i>>3))*W+x*8+(i&7)]
     if(Math.max(...rgb)>112)bytes[i>>3]|=128>>(i&7)
    }
   }
   if(err<cost){cost=err;best=[64+a*8+b,bytes]}
  }
  return best
 }
}
const load=PNG.sync.read(fs.readFileSync('art/load.png'))
const title=Buffer.alloc(6912)
// A single solid ink on black keeps fine outlines continuous across cell
// boundaries. On the heart card the second colour is red on white.
const art=encodeImage(load,0,0,load.width,load.height,256,120)
for(let y=0;y<15;y++)for(let x=0;x<32;x++)cell(title,x,y+5,...art(x,y))
// Pin edge cells where two objects compete for ink. The bit pattern keeps
// the silhouette while following the colour of the larger connected area.
const inkGuide=[
 // [local row, first column, last column, ink]
 [0,29,30,7],[1,14,14,7],[2,18,18,7],[3,14,14,6],
 [4,4,4,5],[8,4,4,7],
 [9,12,12,7],[10,14,14,7],
 [14,4,4,7],[12,2,2,7],
 // Casino chips. Keep stripes continuous from one chip to the next.
 [11,22,25,6],[12,23,25,6],[13,23,25,6],[14,23,25,6],
 [12,22,22,1],
 [13,26,26,2],[13,29,29,2],[14,26,26,2],[14,29,29,2]
]
for(const [y,left,right,c] of inkGuide)for(let x=left;x<=right;x++){
 title[6144+(y+5)*32+x]=64+c
}
// When two forms cross a cell, carve back one edge with black. This
// keeps small pieces of a different object from borrowing the ink.
for(const [x,y,colour,bits] of [
 [17,6,69,[0,0,0,0,0,7,15,14]],
 [4,7,71,[1,1,1,1,0,0,0,0]],
 [8,11,70,[240,240,240,224,96,0,0,0]],
 [7,13,70,[240,240,224,192,0,0,0,0]],
 [11,10,66,[252,254,254,255,255,255,255,255]],
 [11,9,66,[192,224,224,240,240,248,248,252]],
 [11,8,71,[103,113,120,62,63,31,15,7]],
 // One corner pip, tilted with the ace. White ink on red paper
 // keeps the two lobes separate from the rank above them.
 [7,6,87,[248,241,255,255,255,227,193,193]],
 [8,6,87,[7,231,227,243,255,255,159,15]],
 [7,7,87,[192,192,224,224,240,241,251,255]],
 [8,7,87,[15,15,31,63,127,255,255,255]],
 [9,7,87,Array(8).fill(255)],
 [8,8,87,Array(8).fill(255)],
 [9,8,87,Array(8).fill(255)],
 [19,12,71,[0,0,0,0,0,7,7,7]],
 [20,12,65,[0,0,0,1,255,255,255,255]],
 [29,12,66,[0,0,0,0,0,0,248,254]],
 [17,4,70,[0,48,248,192,0,0,0,0]]
])cell(title,x,y+5,colour,bits)
// The lettering is part of the 6,912-byte loading screen. Scale this
// seven-row face to fit the full title above the original illustration.
const glyphs={
 H:[99,99,99,127,99,99,99],
 E:[127,127,96,126,96,127,127],
 A:[28,62,99,99,127,99,99],
 D:[124,126,103,99,103,126,124],
 S:[62,127,96,62,3,127,62],
 U:[99,99,99,99,99,127,62],
 P:[126,127,99,127,126,96,96],
 O:[62,127,99,99,99,127,62],
 L:[96,96,96,96,96,127,127],
 "'":[3,3,2,0,0,0,0],
 M:[99,119,127,107,99,99,99],
 1:[12,28,12,12,12,63],
 2:[62,3,7,28,48,63],
 8:[30,51,30,51,51,30],
 K:[51,54,60,60,54,51]
}
// Both lines use two pixels per column. Shift by one pixel every
// four scanlines to retain the slant of the original logo.
function logoLine(s,top,width,scaleY){
 const advance=ch=>ch===' '?7:ch==="'"?8:16
 const height=glyphs[s[0]].length*scaleY
 const slant=(height-1)>>2
 const span=[...s].reduce((n,ch)=>n+advance(ch),0)-16+width*2+slant
 let x=(256-span)>>1
 if(x<0||top+height>40)throw Error('Logo outside the title area')
 for(const ch of s){
  if(ch!==' ')for(let j=0;j<height;j++){
   const w=ch==="'"?2:width
   const bits=double(glyphs[ch][Math.floor(j/scaleY)])
   const start=x+((height-1-j)>>2)
   for(let k=0;k<2*w;k++)if(bits&(1<<(2*w-1-k))){
    const p=start+k
    title[addr(p>>3,top+j)]|=128>>(p&7)
   }
  }
  x+=advance(ch)
 }
}
const logo="HEADS UP HOLD 'EM"
logoLine(logo,2,7,3)
logoLine('128K',26,6,2)
title.fill(71,6144,6144+64)
title.fill(69,6144+64,6144+96)
// Gold 128K and the four suits sit in their own attribute cells.
for(const row of [3,4])title.fill(70,6144+row*32+12,6144+row*32+20)
for(const [col,suit] of [[9,0],[11,1],[20,3],[22,2]]){
 const ink=suit%2?66:71
 cell(title,col,3,ink,[0,0,0,0,...shapes[suit].slice(0,4)])
 cell(title,col,4,ink,shapes[suit].slice(4))
}
function rule(t,x,y,a,pattern=255){cell(t,x,y,a,[0,0,0,pattern])}
for(let x=0;x<32;x++){
 if(x<8||x>23){
  cell(title,x,3,5,[0,0,0,0,0,0,0,255])
  rule(title,x,21,5)
 }
}
// Only the footer differs on tape. Nine pairs of cells change from
// cyan to gold as CODE and the eight bank blocks finish loading.
const loading=Buffer.from(title)
write(loading,null,168,71,'LOADING')
for(let x=7;x<25;x++){
 const edge=x%2?0x7f:0xfe
 cell(loading,x,23,5,[0,edge,edge,edge,edge,edge,0,0])
}
write(title,null,168,112,'  SPACE   DEAL  ')
write(title,9,185,69,'S SETUP',1)
write(title,65,185,70,'G MODES',1)
write(title,126,185,71,'L RECORDS',1)
write(title,176,185,68,'D DATA',1)
write(title,210,185,69,'H HELP',1)
// The approved screen is already in Spectrum format. Read each cell's
// attribute and eight interleaved scanlines directly, without resampling.
const cast=['portraits','opponents'].map(name=>fs.readFileSync('art/'+name+'.scr'))
if(cast.some(sheet=>sheet.length!==6912))throw Error('Expected full Spectrum portrait screens')
const portraitStart=0xd680,expressions=0xe444,dealer=0xffdc
// Pack the shared table keys into 17 cells immediately before the
// portraits. Drawing this strip at once keeps payouts within a frame.
const footer=Buffer.alloc(6912),footerStart=portraitStart-17*9
for(const [x,key,label] of [[0,'L','RECORDS'],[56,'G','GRAPH'],[104,'H','HELP']]){
 write(footer,x,1,69,key,1)
 write(footer,x+10,1,7,label,1)
}
function portraitCell(player,column,x,y){
 const portraits=cast[player>>2]
 const cx=8+column*8+x,cy=4+(player%4)*5+y
 const attribute=portraits[6144+cy*32+cx]
 const pixels=Array.from({length:8},(_,line)=>portraits[addr(cx,cy*8+line)])
 return [attribute,pixels]
}
// Both sheets change only the centre 16x16 pixels. All 16 patches
// together take the space previously used by four neutral portraits.
for(let id=0;id<8;id++){
 for(const [slot,column] of [2,1].entries()){
  sprite(expressions+36*(8*slot+id),2,2,(x,y)=>portraitCell(id,column,x+1,y+1))
 }
}
// A circular gold disc, with a dark D and one pixel of clear space.
const disc=[
 0,0x07e0,0x1ff8,0x3ffc,0x383c,0x739e,0x73ce,0x73ce,
 0x73ce,0x73ce,0x739e,0x383c,0x3ffc,0x1ff8,0x07e0,0
]
sprite(dealer,2,2,(x,y)=>[70,disc.slice(y*8,y*8+8).map(row=>x?row&255:row>>8)])
const rainbow=x=>[[66,64+16+6,64+48+4,64+32+5][x],[15,31,31,63,63,127,127,255]]
sprite(0xe240,4,1,x=>rainbow(x))
for(let i=0;i<4;i++)cell(gfx,i,0,...rainbow(i))
for(let x=4;x<32;x++)cell(gfx,x,0,15,[])
// Small type keeps room for a five-digit hand number and both blinds.
write(gfx,35,1,15,logo,1)
write(gfx,112,1,14,'128K',1)
write(gfx,136,0,15,'#')
// Hairline separator between hand count and blinds.
cell(gfx,22,0,13,[0,16,16,16,16,16,0,0])
// Hairline dividers, card slots and felt occupy their own attribute cells.
for(const y of [1,12]){
 for(const x of [11,19])for(let i=0;i<4;i++){
  const seg=Array(8).fill(16)
  if(i===0)seg.fill(0,0,3)
  if(i===3)seg.fill(0,5)
  cell(gfx,x,y+i,5,seg)
 }
}
// One clear column either side of the board. Keep the four columns
// at the right clear for the pot and the moving chips, even at 19,998.
for(let y=6;y<11;y++){
 cell(gfx,0,y,4,Array(8).fill(16))
 cell(gfx,31,y,4,Array(8).fill(8))
}
for(const row of [5,11]){
 for(let x=0;x<32;x++){
  if(row===5 ? x>=8&&x<26 : x>=8&&x<24)continue
  let b=[0,0,0,0,255,0,0,0]
  if(!x)b=[0,0,0,0,3,4,8,16]
  if(x===31)b=[0,0,0,0,192,32,16,8]
  if(row===11)b.reverse()
  cell(gfx,x,row,4,b)
 }
}
for(let x=0;x<32;x++){
 rule(gfx,x,16,1)
 if(x<8||x>=24)rule(gfx,x,20,5)
 rule(gfx,x,22,1)
}
font.set([0,254,254,254,254,254,254,0],188*8)
font.set([16,16,16,16,16,16,16,16],184*8)
font.set([0,0,0,255,0,0,0,0],185*8)
font.set([0,16,24,28,24,16,0,0],186*8)
font.set([0,8,24,56,24,8,0,0],187*8)
sprite(0xe324,3,4,(x,y)=>{
 const rows=[]
 for(let k=0;k<8;k++){
  let b=[0x44,0xaa,0x11,0xaa][k%4]
  if(!x)b=(b&31)|160
  if(x===2)b=(b&248)|5
  if((!y&&k===0)||(y===3&&k===7))b=255
  rows.push(b)
 }
 return [64+8+5,rows]
})
sprite(0xe390,4,5,(x,y)=>{
 const rows=[]
 for(let k=0;k<8;k++){
  let b=x===0?128:x===3?1:0
  if((!y&&k===0)||(y===4&&k===7))b=255
  rows.push(b)
 }
 if((x===0||x===3)&&(y===0||y===4)){
  const corner=[63,64,128,128,128,128,128,128]
  if(y===4)corner.reverse()
  for(let k=0;k<8;k++)rows[k]=x?parseInt(corner[k].toString(2).padStart(8,'0').split('').reverse().join(''),2):corner[k]
 }
 return [4,rows]
})
// Each tower is two cells wide. Four versions of the elliptical top
// plus a striped middle section give sixteen heights in 32 scanlines.
// Tile 237 follows the rainbow at the next tile boundary.
for(const [i,rows] of [
 [0,0,0,0x0ff0,0x381c,0x3ffc,0x1db8,0x07e0],
 [0,0,0x0ff0,0x381c,0x3ffc,0x366c,0x1ff8,0x07e0],
 [0,0x0ff0,0x381c,0x3ffc,0x76ee,0x3ffc,0x366c,0x1ff8],
 [0x0ff0,0x781e,0x3ffc,0x66e6,0x3ffc,0,0x76ee,0x3ffc],
 [0x3ffc,0x66e6,0x3ffc,0,0x3ffc,0x7336,0x3ffc,0]
].entries()){
 font.set(rows.map(v=>v>>8),(237+2*i)*8)
 font.set(rows.map(v=>v&255),(238+2*i)*8)
}
// A 32x24 trophy fits between the rack tiles and the first card back.
const cup=[
 0x00000000,0x003ffc00,0x003ffc00,0x03ffffc0,
 0x022ffc40,0x022ffc40,0x022ffc40,0x032ffcC0,
 0x019ff980,0x00dffb00,0x007ffe00,0x001ff800,
 0x000ff000,0x0007e000,0x0003c000,0x00018000,
 0x00018000,0x00018000,0x0003c000,0x0007e000,
 0x000ff000,0x001ff800,0x001ff800,0x00000000
]
sprite(0xe2b8,4,3,(x,y)=>[70,cup.slice(8*y,8*y+8).map(row=>row>>>(24-8*x)&255)])
// Each moving counter is 16 x 8. The larger stack is for a bigger bet.
for(const [i,rows] of [
 [0,[0,0x07e0,0x1c38,0x3ffc,0x36cc,0x1ff8,0x07e0,0]],
 [1,[0x0ff0,0x381c,0x7ffe,0x6db6,0x3ffc,0x76ee,0x3ffc,0x0ff0]]
])sprite(0xe684+18*i,2,1,x=>[70,rows.map(v=>x?v&255:v>>8)])
const word=n=>[n&255,(n>>8)&255]
const blk=(type,bytes)=>{
 const a=Buffer.from([type,...bytes]);return Buffer.from([...word(a.length+1),...a,a.reduce((x,y)=>x^y,0)])
}
const file=(mode,name,data,p1,p2=32768)=>Buffer.concat([blk(0,[mode,...Buffer.from(name.padEnd(10)),...word(data.length),...word(p1),...word(p2)]),blk(255,data)])
const basicNumber=n=>[...Buffer.from(String(n)),14,0,0,...word(n),0]
const line=[0xe7,...basicNumber(0),58,0xda,...basicNumber(0),58,0xfb,58,0xfd,...basicNumber(24575),58,0xef,34,34,0xaa,58,0xef,34,34,0xaf,58,0xf9,0xc0,...basicNumber(24576),13]
// Keep executable tokens away from the 128 editor's workspace at 5CE1.
// The ROM auto-starts at 10, skipping the REM in line 1.
const credit=Buffer.from((' '+logo+' 128K   ZX SPECTRUM ').padEnd(42))
const basic=Buffer.from([0,1,...word(credit.length+2),0xea,...credit,13,0,10,...word(line.length),...line])
const image=fs.readFileSync('build/game.bin')
const map=fs.readFileSync('build/game.map','utf8')
const size=area=>parseInt(map.match(new RegExp('^_'+area+' +[0-9A-F]+ +([0-9A-F]+)','m'))[1],16)
// Both pictures are decoded straight into the hidden ULA screen.
const frame=packPicture(gfx.subarray(0,6912),0.5)
const splash=packPicture(title,1.35)
const titleOffset=0x2500+frame.length,trackOffset=titleOffset+splash.length
if(trackOffset>16384)throw Error('Picture overflows bank 7')
fast.set(frame,0x2500)
fast.set(splash,titleOffset)
const start=area=>parseInt(map.match(new RegExp('^_'+area+' +([0-9A-F]+)','m'))[1],16)
const menu=start('MENU'),lobby=start('LOBBY'),brain=size('BRAIN'),brainBase=start('BRAIN')
const fixedEnd=start('HOME')+size('HOME')
const brainLimit=0xfc00-0xc000,lobbyLimit=footerStart-0xc000
if(brainBase!==0x1c000||!brain||brain>brainLimit)
 throw Error('Bank 1 code overlaps Expert grids')
if(lobby!==0xc000||size('LOBBY')>lobbyLimit||menu<0xe6b0+4*5*9||
   menu+size('MENU')>dealer||0xb800+size('DATA')>fixedEnd)
 throw Error('Menu or data outside its RAM allocation')
console.log('Packed table and title (bytes)',frame.length,splash.length)
gfx.fill(0,0,6912)
sprite(footerStart,17,1,x=>[footer[6144+x],Array.from({length:8},(_,y)=>footer[addr(x,y)])])
// Only now can the portraits replace the unpacked table template.
for(let id=0;id<8;id++)
 sprite(portraitStart+144*id,4,4,(x,y)=>portraitCell(id,0,x,y))
image.copy(gfx,0,lobby,lobby+size('LOBBY'))
image.copy(gfx,menu-0xc000,menu,menu+size('MENU'))
const bin=image.subarray(0,fixedEnd)
const openings=fs.readFileSync('build/openings.bin')
const stats=start('STATS'),statsEnd=stats+size('STATS')
if(openings.length!==169*19||stats!==0x2c000+openings.length||
   statsEnd>0x2db00)
 throw Error('Bank 0 code overlaps the opening table or text renderer')
const resume=start('CONTINUE'),resumeEnd=resume+size('CONTINUE')
if(resume!==0x2e264||resumeEnd>0x2efe0)throw Error('Resume code overlaps match statistics')
const bank0=Buffer.concat([openings,image.subarray(stats,statsEnd),image.subarray(resume,resumeEnd)])
const viewsEnd=start('VIEWS')+size('VIEWS')
if(start('VIEWS')!==0x3c000||viewsEnd>0x3db00)
 throw Error('Bank 4 code overlaps text resources')
const progressEnd=start('PROGRESS')+size('PROGRESS')
if(start('PROGRESS')!==0x3e400||progressEnd>0x40000)
 throw Error('Progress outside upper bank 4')
if(start('COLLECTION')!==0x4e400||start('COLLECTION')+size('COLLECTION')!==image.length||image.length>0x50000)
 throw Error('Collection outside upper bank 3')
const views=image.subarray(start('VIEWS'),viewsEnd),progress=image.subarray(start('PROGRESS'),progressEnd)
const collection=image.subarray(start('COLLECTION'))
const prizes=fs.readFileSync('build/cabinet.bin')
if(!prizes.length||prizes.length>0x1b00)throw Error('Invalid lower bank 3 artwork')
// Give the loader exactly the occupied bank spans. The first tape file
// stays the standard Spectrum BASIC auto-loader.
function assemble(end){
 execFileSync('pasmo',['--equ','EXPERT_SIZE='+brain,'--equ','DATA_SIZE='+(end-0x1b00),
  '--equ','TRACK_DATA='+(0xc000+trackOffset),
  '--equ','BANK0_SIZE='+bank0.length,'--equ','RESUME_SIZE='+size('CONTINUE'),
  '--equ','VIEWS_SIZE='+views.length,
  '--equ','PROGRESS_SIZE='+progress.length,
  '--equ','COLLECTION_SIZE='+collection.length,
  '--equ','PRIZES_SIZE='+prizes.length,
  '--equ','TITLE_DATA='+(0xc000+titleOffset),'native/boot.asm','build/boot.bin','build/boot.sym'])
 return fs.readFileSync('build/boot.bin')
}
// The last three scores are build inputs. Share identical eight-step
// bars across melodies and accompaniments in a single bank 7 dictionary.
const scores=assemble(trackOffset).subarray(-1536)
const bars=[],indices=[]
for(let i=0;i<scores.length;i+=8){
 const bar=scores.subarray(i,i+8)
 let id=bars.findIndex(b=>b.equals(bar))
 if(id<0)id=bars.push(bar)-1
 indices.push(id)
}
const packed=Buffer.concat([Buffer.from(indices),...bars])
const musicLimit=trackOffset+packed.length
const animationOffset=0xfb00-0xc000
if(musicLimit>animationOffset||bars.length>256)throw Error('Music overlaps title animation')
fast.set(packed,trackOffset)
// At the top of each stack the star grows from a point to seven
// pixels across. Save the precise cell to restore after each glint.
const stars=[
 [0,0,0,16,0,0,0,0],
 [0,0,16,56,16,0,0,0],
 [0,16,16,124,16,16,0,0],
 [16,16,56,254,56,16,16,0]
]
const glints=[]
for(const [x,y] of [[20,17],[24,16],[29,17]]){
 const offset=(y-16)*32+x
 const original=Array.from({length:8},(_,i)=>title[addr(x,y*8+i)])
 glints.push(offset,title[6144+y*32+x],...original)
 // Keep the chip silhouette around a one-pixel outline so the white
 // sparkle never cuts a square hole in the rim.
 for(const star of stars){
  const pose=star.map((row,i)=>{
   const outline=(row<<1)|(row>>1)|star[i-1]|star[i+1]
   return row|(original[i]&~outline)
  })
  glints.push(offset,71,...pose)
 }
}
fs.writeFileSync('build/glints.bin',Buffer.from(glints))
execFileSync('pasmo',['native/title.asm','build/title.bin'])
const animation=fs.readFileSync('build/title.bin')
const end7=animationOffset+animation.length
if(end7>16384)throw Error('Title animation overflows bank 7')
fast.set(animation,animationOffset)
console.log('Score bytes in bank 7',packed.length)
const boot=assemble(end7)
// Pasmo emits zero padding between its two ORGs. Leave the SDCC code in
// that gap untouched and fail the build if any of the three regions grow
// into their neighbours.
const asm=Object.fromEntries([...fs.readFileSync('build/boot.sym','utf8')
 .matchAll(/^(\w+)\s+EQU\s+([0-9A-F]+)H/gm)].map(m=>[m[1],parseInt(m[2],16)]))
const {bootEnd,extraMusic,musicEnd}=asm
for(const [a,b,end] of [[asm.scoreA,asm.scoreB,asm.scoreEnd],
 [asm.jumpA,asm.jumpB,asm.velvetA],[asm.velvetA,asm.velvetB,musicEnd],
 [asm.swingA,asm.swingB,asm.loungeA],[asm.loungeA,asm.loungeB,asm.finalA],
 [asm.finalA,asm.finalB,asm.scoresEnd]]){
 if(b-a!==256||end-b!==256)throw Error('Each track needs 256 lead and 256 accompaniment steps')
 const count=(asm.periodEnd-asm.periods)/2,dyads=(asm.dyadEnd-asm.dyads)/2
 for(let i=0;i<256;i++){
  const key=boot[a+i-0x6000],base=key&63,attack=base+[0,-1,0,1][key>>6]
  const left=boot[b+i-0x6000]
  if(key&&(!base||!attack||base>=count||attack>=count))throw Error('Lead note out of range')
  if(left<128?left>=count:left-128>=dyads)throw Error('Invalid accompaniment')
 }
}
if(!boot.subarray(asm.swingA-0x6000).equals(scores))throw Error('Inconsistent packed scores')
if(!(asm.sharedArt===0x764&&asm.loaderEnd<=0x6040&&bootEnd>0x6000&&bootEnd<=0x6800&&0x6800+size('CODE')<=extraMusic&&
 extraMusic<asm.selectEnd&&asm.selectEnd<=asm.playingScore&&asm.playingScore===0xb100&&
 asm.playlist===0xb300&&musicEnd<=0xb800&&boot.length===asm.scoresEnd-0x6000&&
 bin.length>=0xb800&&bin.length<=0xbb00&&bin[0x6800]===0xc3))throw Error('Program overlaps reserved memory')
boot.copy(bin,0x6000,0,bootEnd-0x6000)
boot.copy(bin,extraMusic,extraMusic-0x6000,musicEnd-0x6000)
// Count each independently usable span once. Keep format-specific
// padding separate. Do not count stack, vectors or gaps inside tables.
const gaps={
 bank0:0x1b00-bank0.length+0xefe0-0xdb00-asm.sharedArt,
 bank3:16384-prizes.length-asm.sharedArt-collection.length,
 bank4:16384-views.length-asm.sharedArt-progress.length,
 fixed:extraMusic-0x6800-size('CODE'),opponents:brainLimit-brain,
 events:lobbyLimit-size('LOBBY'),menus:dealer-menu-size('MENU'),
 bank7:animationOffset-musicLimit+16384-end7
}
const slack={
 data:0xbb00-fixedEnd,cardPage:0xbc00-0xbbe0,boot:0x6800-bootEnd,
 loader:0x6040-asm.loaderEnd,music:0xb800-musicEnd+asm.playingScore-asm.selectEnd,help:guideSlack,
 player:512-179 // Library size checked in native/poker.h
}
const sum=obj=>Object.values(obj).reduce((a,b)=>a+b)
console.log('Free bank and program spans',gaps,sum(gaps))
console.log('Other gaps and format padding',slack,sum(slack))
const free=sum(gaps)+sum(slack)
console.log('Total spare across all regions (bytes)',free)
if(free<8192)throw Error('Less than 8 KiB left across all regions')
bin.fill(0,0xb800,0xb800+size('DATA'))
const tap=Buffer.concat([file(0,'HEADS UP',basic,10,basic.length),file(3,"HOLD 'EM",loading,16384),
 file(3,'128K',bin.subarray(0x6000),0x6000),blk(255,fast.subarray(0x1b00,end7)),blk(255,gfx),
 blk(255,image.subarray(brainBase,brainBase+brain)),blk(255,bank0),blk(255,views),blk(255,progress),
 blk(255,prizes),blk(255,collection)])
fs.writeFileSync('dist/HeadsUpHoldEm128K.tap',tap)
console.log(tap.length+' byte tape')
// Test-only symbols. The web runtime has no access to the game's state.
const refs=Object.fromEntries([...map.matchAll(/^\s*([\dA-F]{8})  _(\w+)\s+(?:main|effects|expert|match|events|reveal|setup|chips|stats|outs|views)$/gm)].map(m=>[m[2],parseInt(m[1],16)&0xffff]))
if(asm.brainBytes!==brain)throw Error('Tape length mismatch')
console.log('Expert bank code and constants:',brain,'bytes')
fs.writeFileSync('tools/symbols.json',JSON.stringify(refs,null,2)+'\n')
