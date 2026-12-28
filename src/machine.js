import {Z80} from 'z80-emulator'

export const FRAME=70908
const recordSize=179,headerSize=17,bodySize=3+recordSize
const headerStart=0x1b80,bodyStart=headerStart+headerSize
// Each TAP block adds two length bytes, a flag and a checksum.
export const playerTapeSize=headerSize+bodySize+8
const keymap='~ZXCVASDFGQWERT1234509876POIUY\rLKJH ~MNB'
const delays=[6,5,4,3,2,1,0,0]
const word=(a,i)=>a[i]+(a[i+1]<<8)
function tapBlock(flag,bytes){
 const n=bytes.length+2
 return [n&255,n>>8,flag,...bytes,bytes.reduce((a,b)=>a^b,flag)]
}
function blocks(tape){
 const result=[]
 for(let i=0;i<tape.length;){
  const len=word(tape,i)
  const bytes=tape.subarray(i+2,i+2+len)
  if(len<2||bytes.length!==len||bytes.reduce((a,b)=>a^b,0))throw Error('Tape checksum failed')
  result.push(bytes)
  i+=len+2
 }
 return result
}

// Dedicated 128K machine. Fast load the SCREEN$ and CODE named by the
// BASIC bootstrap. The Z80 takes over, including all subsequent paging.
export class Spectrum{
 constructor(tape){
  this.banks=Array.from({length:8},()=>new Uint8Array(16384))
  this.keys=new Uint8Array(8).fill(0xff)
  this.ay=new Uint8Array(16)
  this.select=this.border=this.page=this.tStateCount=0
  this.ula=5
  this.cpu=new Z80(this)
  this.tape=blocks(tape)
  for(let i=2;i<=4;i+=2){
   const h=this.tape[i], data=this.tape[i+1]
   if(h[0]||h[1]!==3||word(h,12)!==data.length-2||data[0]!==255)throw Error('Invalid CODE block')
   const start=word(h,14)
   for(let j=1;j<data.length-1;j++)this.writeMemory(start+j-1,data[j])
   this.cpu.regs.pc=start
  }
  this.block=6
  this.tStateCount=0
 }
 // LD-BYTES is the only ROM routine used after the BASIC loader.
 loadBytes(){
  const r=this.cpu.regs,b=this.tape[this.block++]
  if(!b||r.a!==b[0]||r.de+2!==b.length)throw Error('Tape out of sync')
  for(let j=0;j<r.de;j++)this.writeMemory(r.ix+j,b[j+1])
  r.ix=(r.ix+r.de)&65535
  r.de=0
  r.f|=1
  r.pc=this.cpu.popWord()
 }
 get screen(){return this.banks[this.ula].subarray(0,6912)}
 get saved(){return this.banks[5].subarray(0x1e00,0x1e00+recordSize)}
 // The title prepares the two cassette payloads in idle simulation RAM.
 // Only the emulator supplies the TAP framing and file picker.
 enableFiles(){this.banks[5][0x1b7f]=1}
 get readyToSave(){return !!this.banks[5][0x1b7f]&&!this.banks[5][0x1b7d]}
 exportTape(){
  const bank=this.banks[5]
  return Uint8Array.of(...tapBlock(0,bank.subarray(headerStart,bodyStart)),
   ...tapBlock(255,bank.subarray(bodyStart,bodyStart+bodySize)))
 }
 importTape(tape){
  const bank=this.banks[5]
  bank[0x1b7e]=0
  if(tape.length!==playerTapeSize)return
  let parts
  try{parts=blocks(tape)}catch{return}
  const [header,data]=parts
  if(parts.length!==2||header.length!==headerSize+2||header[0]||data.length!==bodySize+2||data[0]!==255)return
  bank.set(header.subarray(1,-1),headerStart)
  bank.set(data.subarray(1,-1),bodyStart)
  bank[0x1b7e]=1
 }
 key(k,down){
  const i=keymap.indexOf(k)
  if(i<0)return
  const row=i/5|0,mask=1<<(i%5)
  if(down)this.keys[row]&=~mask
  else this.keys[row]|=mask
 }
 // Approximate 128K memory contention for ULA fetches on odd pages.
 busy(a){
  if((a&0xc000)===0x4000||(a>=0xc000&&(this.page&1))){
   const t=this.tStateCount-14361
   if(t>=0&&t<43776&&t%228<128)this.tStateCount+=delays[t%228&7]
  }
 }
 readMemory(a){
  if(a<16384)return 255
  this.busy(a)
  return this.banks[a<32768?5:a<49152?2:this.page][a&16383]
 }
 writeMemory(a,v){
  if(a<16384)return
  this.busy(a)
  this.banks[a<32768?5:a<49152?2:this.page][a&16383]=v
 }
 readPort(port){
  if(port&1)return (port&0xc002)===0xc000?this.ay[this.select]:255
  let v=0xbf
  for(let i=0;i<8;i++)if(!(port&(256<<i)))v&=this.keys[i]
  return v
 }
 writePort(port,v){
  if(!(port&1))this.border=v&7
  if(!(port&0x8002)&&!this.locked){
   this.page=v&7;this.ula=v&8?7:5;this.locked=v&32
  }
  if((port&0xc002)===0xc000)this.select=v&15
  if((port&0xc002)===0x8000)this.ay[this.select]=v
 }
 contendMemory(){}
 contendPort(){}
 frame(){
  const r=this.cpu.regs
  this.cpu.maskableInterrupt()
  while(this.tStateCount<FRAME){
   if(r.halted){
    const n=Math.ceil((FRAME-this.tStateCount)/4)
    r.r=(r.r+n)&255
    this.tStateCount+=4*n
    break
   }
   if(r.pc===0x0556)this.loadBytes()
   else if(r.pc<0x4000)throw Error('Unexpected ROM call at '+r.pc.toString(16))
   else this.cpu.step()
  }
  this.tStateCount-=FRAME
 }
}

// Decode only the exposed ULA page, including shared ink/paper intensity.
// The 32 by 24 character cells are surrounded by a plain hardware border.
export function display(memory,border,flash,rgba){
 const palette=Array.from({length:16},(_,c)=>{
  const b=c&8?255:205
  return [c&2?b:0,c&4?b:0,c&1?b:0,255]
 })
 for(let y=0;y<240;y++){
  let p=y*320*4
  for(let x=0;x<320;x+=8){
   let fg=palette[border],bg=fg,pixels=0
   if(y>=24&&y<216&&x>=32&&x<288){
    const row=y-24,col=(x-32)>>3
    const a=memory[6144+(row>>3)*32+col],bright=(a>>3)&8
    fg=palette[bright|(a&7)];bg=palette[bright|((a>>3)&7)]
    pixels=memory[((row&192)<<5)|((row&7)<<8)|((row&56)<<2)|col]
    if(flash&&(a&128))pixels^=255
   }
   for(let bit=128;bit;bit>>=1){
    const c=pixels&bit?fg:bg
    rgba[p++]=c[0];rgba[p++]=c[1];rgba[p++]=c[2];rgba[p++]=255
   }
  }
 }
}
