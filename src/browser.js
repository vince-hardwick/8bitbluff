import {Spectrum,FRAME,display,playerTapeSize} from './machine.js'
import {keypad} from './keys.js'

const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false})
const privacy=document.querySelector('footer details')
privacy?.addEventListener('toggle',()=>{
 if(privacy.open)privacy.scrollIntoView({block:'nearest'})
})
// Return Enter to the game after a download or a visit to another tab.
for(const link of document.querySelectorAll('footer a')){
 link.addEventListener('click',()=>canvas.focus({preventScroll:true}))
}
const picture=ctx.createImageData(320,240)
// The emulated raster includes 32 border pixels left/right and 24 above/below.
// Centre it over the native canvas so only the active picture is scaled.
function render(frame){
 display(machine.screen,machine.border,frame&16,picture.data)
 ctx.putImageData(picture,(canvas.width-picture.width)/2,(canvas.height-picture.height)/2)
}
// The single player record is independent of the old four-seat save.
const storage='8bitbluff.player.v2'
const warning=document.querySelector('#save-warning')
let saveFailed=false,canSave=false
warning.onclick=()=>{warning.hidden=true}
function storageError(){
 if(!saveFailed)warning.hidden=false
 saveFailed=true
}
let audio,channels,last='',machine
// The program uses AY tone mode on A, B and C, with software-controlled
// volumes. No audio samples or note sequences reside in the host.
function enableSound(){
 if(!window.AudioContext)return
 if(!audio){
  audio=new AudioContext()
  // Roll off the hard upper harmonics of an ideal square oscillator.
  // The period, amplitude and envelopes still come from the AY registers.
  const speaker=audio.createBiquadFilter()
  speaker.type='lowpass';speaker.frequency.value=1300;speaker.Q.value=-3
  speaker.connect(audio.destination)
  channels=Array.from({length:3},()=>{
   const osc=audio.createOscillator(),amp=audio.createGain()
   osc.type='square';amp.gain.value=0
   osc.connect(amp);amp.connect(speaker);osc.start()
   return {osc,amp}
  })
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
function sound(ay){
 if(!channels)return
 channels.forEach(({osc,amp},i)=>{
  const period=ay[i*2]|(ay[i*2+1]&15)<<8
  const vol=(ay[7]&(1<<i))||!period?0:ay[8+i]&15
  if(vol)osc.frequency.value=Math.min(20000,1773400/(16*period))
  amp.gain.setTargetAtTime(vol?0.11*Math.pow(1.414,vol-15):0,audio.currentTime,0.005)
 })
}
function persist(){
 if(!canSave||!machine.readyToSave)return
 const text=btoa(String.fromCharCode(...machine.saved))
 if(text===last)return
 try{
  localStorage.setItem(storage,text)
  last=text
  warning.hidden=true
  saveFailed=false
 }catch{storageError()}
}
async function start(){
 const request=await fetch('./8BitBluff.tap?v=39')
 if(!request.ok)throw Error('Could not read tape')
 machine=new Spectrum(new Uint8Array(await request.arrayBuffer()))
 try{
  const stored=localStorage.getItem(storage)
  if(stored!==null){
   const data=atob(stored)
   if(data.length!==machine.saved.length)throw Error('Unreadable player record')
   machine.saved.set(Uint8Array.from(data,c=>c.charCodeAt(0)))
   last=stored
  }
  canSave=true
 }catch{
  // A failed read does not mean this browser has no saved player.
  warning.firstChild.data='Could not read your save. Automatic saving is off for this session. Retry by reloading, or export new progress from Data first. '
  storageError()
 }
 window.addEventListener('pagehide',persist)
 // Hold even a short tap across one ULA interrupt scan.
 const pending=[]
 function queue(key,mode){
  pending.push([key,true,mode],[key,false])
 }
 function tap(key,mode){
  enableSound()
  if(!fileAction(key,mode))queue(key,mode)
 }
 const touchKeys=keypad(tap)
 // The keyboard group is display metadata only. A tap enters the same
 // matrix as a physical key and must survive one complete interrupt scan.
 const group=()=>machine.cpu.regs.im===2?machine.banks[5][0x1b13]:0
 // Browser file pickers need a direct user gesture. Only the Data menu
 // can request one. Pass the resulting bytes to the game for approval.
 const picker=document.createElement('input')
 picker.type='file';picker.accept='.tap'
 let choosing=false
 picker.oncancel=()=>{choosing=false}
 picker.onchange=async()=>{
  const file=picker.files[0]
  let bytes=new Uint8Array()
  try{
   if(file?.size===playerTapeSize)bytes=new Uint8Array(await file.arrayBuffer())
  }catch{}
  choosing=false
  if(!file||group()!==53)return
  pending.push(['2',true,53,bytes],['2',false])
 }
 function fileAction(k,mode){
  if(choosing)return true
  if(mode!==53||k!=='1'&&k!=='2')return false
  if(group()!==53||pending.length||machine.banks[5][0x1b02])return true
  if(k==='2'){
   picker.value=''
   choosing=true
   picker.click()
  }else{
   const a=document.createElement('a')
   a.download='8BitBluff-Data.tap'
   a.href=URL.createObjectURL(new Blob([machine.exportTape()],{type:'application/octet-stream'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   queue('1',53)
  }
  return true
 }
 // Portrait taps are shortcuts for the same eight Spectrum number keys.
 canvas.addEventListener('click',e=>{
  if(group()!==37)return
  const box=canvas.getBoundingClientRect()
  const col=Math.floor((e.clientX-box.left)*4/box.width)
  const y=(e.clientY-box.top)*192/box.height
  if(col>=0&&col<4&&y>=16&&y<168&&(y<88||y>=96))
   tap(String(1+col+(y>=96?4:0)),37)
 })
 function scan(){
  const [key,down,mode,file]=pending[0]
  if(mode){
   const current=group()
   if(!current||machine.banks[5][0x1b02])return
   if(current!==mode){pending.splice(0,2);return}
  }
  if(file)machine.importTape(file)
  machine.key(key,down)
  pending.shift()
 }
 let frame=0,then=performance.now(),elapsed=0
 function keyboard(e){
  if(e.target.closest?.('a')&&e.key==='Enter')return
  if(e.target.closest?.('summary')&&(e.key==='Enter'||e.key===' '))return
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.key==='Enter'?'\r':e.key==='Backspace'?'D':e.key.toUpperCase()
  if(!/^[A-Z0-9 \r]$/.test(k))return
  e.preventDefault()
  if(e.repeat)return
  if(e.type==='keydown'){
   enableSound()
   if(fileAction(k,group()))return
  }
  pending.push([k,e.type==='keydown'])
 }
 window.addEventListener('keydown',keyboard)
 window.addEventListener('keyup',keyboard)
 window.addEventListener('blur',()=>{pending.length=0;machine.keys.fill(255);persist()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){persist();audio?.suspend()}
  else {then=performance.now();audio?.resume().catch(()=>{})}
 })
 const ms=FRAME/3546.8
 function tick(now){
  elapsed+=Math.min(now-then,100);then=now
  if(elapsed>=ms){
   while(elapsed>=ms){
    if(machine.cpu.regs.iff1&&pending.length)scan()
    machine.frame();frame++;elapsed-=ms
    if((group()===1||group()===56)&&!machine.readyToSave)machine.enableFiles()
    if(frame%20===0)persist()
   }
   if(machine.cpu.regs.im===2)touchKeys(group())
   render(frame)
   sound(machine.ay)
  }
  requestAnimationFrame(tick)
 }
 render(0)
 requestAnimationFrame(tick)
}
start().catch(err=>{console.error(err);canvas.replaceWith('Tape load failed. Reload to retry.')})
