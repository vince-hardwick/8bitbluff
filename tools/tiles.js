// Original proportional capitals drawn at the Spectrum's native resolution.
// Each integer describes a row, right-justified. The two sizes are drawn
// independently so diagonals and counters survive at five pixels high.
const regular = {
 A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
 C:[15,16,16,16,16,16,15], D:[28,18,17,17,17,18,28],
 E:[15,8,8,14,8,8,15], F:[15,8,8,14,8,8,8],
 G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17],
 I:[3,3,3,3,3,3,3], J:[7,2,2,2,2,18,12],
 K:[17,18,20,24,20,18,17], L:[8,8,8,8,8,8,15],
 M:[65,99,85,73,65,65,65], N:[17,25,25,21,19,19,17],
 O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16],
 Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14], V:[17,17,17,17,10,10,4],
 W:[65,65,65,73,73,85,34], X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
 0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14],
 2:[14,17,1,2,4,8,31], 3:[30,1,1,14,1,1,30],
 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
 6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8],
 8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14],
 '.':[0,0,0,0,0,3,3], ',':[0,0,0,0,3,1,2], "'":[1,1,0,0,0,0,0],
 '-':[0,0,0,15,0,0,0], '+':[0,4,4,31,4,4,0], ':':[0,3,3,0,3,3,0],
 '/':[1,1,2,4,8,16,16], '=':[0,0,15,0,15,0,0], '?':[14,17,1,6,4,0,4],
 '%':[49,50,4,8,16,38,6], '#':[10,10,31,10,31,10,10],
 '@':[0,0,0,9,22,0,0], '_':[0,0,0,0,0,0,31],
 '>':[0,4,2,1,2,4,0], '<':[0,1,2,4,2,1,0]
}
const small = {
 A:[6,9,15,9,9], B:[14,9,14,9,14], C:[7,8,8,8,7],
 D:[14,9,9,9,14], E:[7,4,6,4,7], F:[7,4,6,4,4],
 G:[7,8,11,9,7], H:[9,9,15,9,9], I:[1,1,1,1,1],
 J:[3,1,1,9,6], K:[9,10,12,10,9], L:[4,4,4,4,7],
 M:[17,27,21,17,17], N:[9,13,15,11,9], O:[6,9,9,9,6],
 P:[14,9,14,8,8], Q:[6,9,9,10,5], R:[14,9,14,10,9],
 S:[7,8,6,1,14], T:[7,2,2,2,2], U:[9,9,9,9,6],
 V:[17,17,10,10,4], W:[17,17,21,21,10], X:[9,9,6,9,9],
 Y:[17,10,4,4,4], Z:[15,1,6,8,15],
 0:[6,9,9,9,6], 1:[2,6,2,2,7], 2:[14,1,6,8,15],
 3:[14,1,6,1,14], 4:[2,6,10,15,2], 5:[15,8,14,1,14],
 6:[7,8,14,9,6], 7:[15,1,2,4,4], 8:[6,9,6,9,6], 9:[6,9,7,1,14],
 '.':[0,0,0,0,1], ',':[0,0,0,1,2], "'":[1,1,0,0,0],
 '-':[0,0,7,0,0], '+':[0,2,7,2,0], ':':[0,1,0,1,0],
 '/':[1,2,2,4,8], '=':[0,7,0,7,0], '?':[6,1,2,0,2],
 '%':[17,2,4,8,17], '#':[10,31,10,31,10],
 '@':[0,0,5,10,0], '_':[0,0,0,0,7], '>':[4,2,1,2,4], '<':[1,2,4,2,1]
}
export const faces=[regular,small].map((source,size)=>{
 const face=Buffer.alloc(512)
 for(const [ch,rows] of Object.entries(source)){
  const w=/[0-9]/.test(ch)?5-size:32-Math.clz32(Math.max(...rows))
  const pos=(ch.charCodeAt(0)-32)*8
  if(w>7||rows.length!==7-2*size)throw Error('Invalid bitmap '+ch)
  face[pos]=w+1
  face.set(rows.map(bits=>bits<<(8-w)),pos+1)
 }
 face[0]=size?3:4
 return face
})
export const addr=(x,y)=>((y&192)<<5)|((y&7)<<8)|((y&56)<<2)|x
// Rasterise static captions for the loading picture and menus using the
// same advances, pixel coordinates and colour cells as the Z80 blitter.
export function write(t,x,y,a,s,small=0){
 const face=faces[small]
 const offsets=Array.from(s,c=>(c.charCodeAt(0)-32)*8)
 if(x===null)x=(257-offsets.reduce((v,i)=>v+face[i],0))>>1
 for(const i of offsets){
  const step=face[i]
  if(!step||x+step-1>256)throw Error('Invalid caption '+s)
  for(let j=0;j<7-small*2;j++){
   for(let k=0;k<step-1;k++){
    const bit=x+k,col=bit>>3
    t[6144+((y+j)>>3)*32+col]=a
    if(face[i+j+1]&(128>>k))t[addr(col,y+j)]|=128>>(bit&7)
   }
  }
  x+=step
 }
}

// Standalone ranks are centred in their own attribute cells. Tens use
// two hand-drawn digits in one tile, including the rotated corner.
export const rankTiles=Array.from('23456789TJQKA',r=>{
 const rows=r==='T'?[78,202,74,74,74,74,238]:regular[r].map(v=>v<<2)
 return [0,...rows]
})
