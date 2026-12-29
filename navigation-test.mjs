// Return routes from issue #2. Each input goes through the Spectrum keyboard.
// On touch runs, only clicks emitted by the real browser keypad can send a key.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test} from 'node:test'
import {Spectrum} from './src/machine.js'
import {keypad} from './src/keys.js'
import {controls,gameTape,saveOffsets,stageMatchPoint,checkedFlop,lastRound,replayDeal,parseCards,presentation} from './tools/spectrum-test.mjs'

const tape=fs.readFileSync(gameTape)
const symbols=JSON.parse(fs.readFileSync('tools/symbols.json'))
let m
const {hit,until,label}=controls(()=>m)
const prompt=()=>m.readMemory(0x5b13)
function boot(saved,web=true){
 m=new Spectrum(tape)
 if(saved)m.saved.set(saved)
 until([1,56])
 if(web)m.enableFiles()
}

// Only the DOM boundary is simulated. Reuse the same pad across mode changes.
function touchPad(){
 let buttons,pressed
 function element(){
  return {children:[],attrs:new Set(),
   querySelector(){return this},append(child){this.children.push(child)},
   replaceChildren(...rows){buttons=rows.flatMap(row=>row.children)},
   addEventListener(type,fn){if(type==='click')this.click=fn},
   hasAttribute(k){return this.attrs.has(k)},setAttribute(k){this.attrs.add(k)},removeAttribute(k){this.attrs.delete(k)}
  }
 }
 const pad=element()
 globalThis.document={querySelector:()=>pad,createElement:element}
 const update=keypad((key,mode)=>{assert.equal(mode,prompt());pressed=key})
 return key=>{
  update(prompt())
  const cap=key===' '?'Space':key==='\r'?'Enter':key
  const button=buttons.find(b=>b.children[0].textContent===cap)
  assert(button&&!button.disabled,'No enabled '+cap+' button on prompt '+prompt())
  if(key==='Z')assert.equal(button.children[1].textContent,'Title')
  pressed=null
  button.click()
  assert.equal(pressed,key)
  return pressed
 }
}

const cases=new Set(),prompts=new Set()
function route(id,name,arrive,steps,inputs=['keyboard','touch']){
 for(const input of inputs)test((id?id+' ':'')+name+' / '+input,()=>{
  const tap=input==='touch'?touchPad():key=>key
  arrive()
  const start=prompt()
  const before=m.saved.slice()
  const title=before[saveOffsets.game]?56:1
  assert(steps.length<=3)
  const path=[]
  for(const [key,expected=title] of steps){
   path.push(key===' '?'Space':key)
   try{
    hit(tap(key),typeof expected==='function'?expected():expected)
    assert.deepEqual(m.saved,before,'Return changed player data')
   }catch(e){
    throw Error(path.join(' → ')+' reached prompt '+prompt()+'. '+e.message,{cause:e})
   }
  }
  assert.equal(prompt(),title)
  prompts.add(start)
  prompts.add(title)
  if(id)cases.add(id+' '+input)
 })
}

const back=[[' ']],shortcut=[['Z',8],['Y']]
const titleMenu=[['T',8],['Y']]
function savedTitle(start=free){start();hit('Z',8);hit('Y',56)}
function summary(start){savedTitle(start);hit(' ',57)}

function finishedEvent(){finish(event,false,30)}
route(89,'Event elimination',finishedEvent,shortcut)

const enter='\r'
function competition(id){
 boot();hit('G',21);hit(String(id),id===9?42:22)
}
function standings(){
 competition(9);hit(enter,43)
}
route(35,'Modes',()=>{boot();hit('G',21)},shortcut)
for(let id=1;id<=8;id++){
 route(36,'Event preview '+id,()=>competition(id),[[' ',21],...shortcut])
}
route(37,'Replace save before event',()=>{
 boot();hit(' ',2);hit('S',14);hit('G',21);hit('1',22);hit(enter,8)
},[['N',21],...shortcut])
route(38,'League introduction',()=>competition(9),[[' ',21],...shortcut])
route(39,'Standings',standings,shortcut)
route(40,'Fixtures',()=>{standings();hit('F',44)},shortcut)
route(41,'Replace season',()=>{standings();hit('N',8)},[['N',43],...shortcut])
route(42,'Replace save before fixture',()=>{
 boot();hit(' ',2);hit('S',14);hit('G',21);hit('9',42);hit(enter,43);hit(enter,8)
},[['N',43],...shortcut])
function results(){finishedEvent();hit(' ',24)}
route(91,'Results',results,shortcut)
route(92,'Results → Graph',()=>{results();hit('G',39)},[[' ',24],...shortcut])

function free(){boot();hit(' ',2)}
function setup(){boot();hit('S',5)}
for(const [id,name,key,mode] of [[22,'blinds','6',16],[23,'stacks','7',17]]){
 route(id,'Setup → '+name,()=>{setup();hit(key,mode)},shortcut)
 route(id+6,'Custom '+name,()=>{setup();hit(key,mode);hit('A',4)},[[' ',mode],...shortcut])
}
route(45,'Bet size',()=>{free();hit('R',3)},shortcut)
route(46,'Typed bet',()=>{free();hit('R',3);hit('N',4)},[[' ',3],...shortcut])

function checkRemainingTime(){
 label(50,112,'8S')
 // Count to expiry, excluding the automatic fold and subsequent payout.
 let frames=0
 while(prompt()&&frames<500){m.frame();frames++}
 assert(frames>=350&&frames<=390,'Remaining decision frames '+frames)
 until(9,140)
}

test('Declining Title during a timed raise preserves the bet and remaining clock',()=>{
 setup();hit('D',5);hit(enter,2)
 for(let i=0;i<110;i++)m.frame()
 hit('R',3);hit('A',3)
 const before=m.screen.slice(),saved=m.saved.slice()
 hit('Z',8)
 for(let i=0;i<550;i++)m.frame()
 hit('N',3)
 assert.deepEqual(m.screen,before)
 assert.deepEqual(m.saved,saved)
 // Still counts down from roughly eight seconds, not a fresh ten.
 checkRemainingTime()
})


// Each origin matters. In particular, the same Trophy cabinet can have
// Records, Achievements or a completed hand beneath it.
function sideScreens(first,name,start,kind,fresh=false){
 const records=fresh?10:7
 let parent
 const viaTable=[[' ',()=>parent],...shortcut]
 const routes=[
  ['Records',[['L',records]],kind==='title'?back:shortcut],
  ['Help',[['H',fresh?20:19]],kind==='title'?back:viaTable],
  ['Records → Trophies',[['L',records],['T',50]]],
  ['Records → Achievements',[['L',records],['A',49]]],
  ['Records → Achievements → Trophies',[['L',records],['A',49],['T',50]]]
 ]
 if(kind==='payout')routes.push(['Achievements',[['A',49]]],['Achievements → Trophies',[['A',49],['T',50]]])
 if(kind!=='title')routes.push(['Graph',[['G',39]],viaTable])
 for(const [i,[view,keys,exit=shortcut]] of routes.entries()){
  route(first+i,name+' → '+view,()=>{
   start();parent=prompt()
   for(const [key,mode] of keys)hit(key,mode)
  },exit)
 }
}
sideScreens(1,'Fresh Title',()=>boot(),'title',true)
sideScreens(6,'Saved Title',()=>savedTitle(),'title')
route(11,'Saved game summary',()=>summary(),back)
route(12,'Replace from summary',()=>{summary();hit('N',8)},[['N',57],...back])
route(13,'Continued free play',()=>{summary();hit(enter,2)},shortcut)
route(14,'New match after replacement',()=>{summary();hit('N',8);hit('Y',2)},shortcut)

function data(){boot();hit('D',53)}
route(15,'Browser data',data,back)
route(16,'Replace player data',()=>{
 data();m.importTape(m.exportTape());hit('2',55)
},[['N',53],...back])
for(const [i,key,name] of [[17,'1','record'],[18,'2','play']]){
 route(i,'Tape '+name,()=>{
  boot(undefined,false);hit('D',52);hit(key,54)
 },[[' ',52],...back],['keyboard'])
}
route(19,'Setup',setup,titleMenu)
for(const [i,key,name,p] of [
 [20,'2','Rename',6],[21,'4','Opponent',37],[24,'8','Blind interval',4],
 [25,'9','Suit colours',18],[26,'0','Table style',38],[27,'A','Tracks',51]
])route(i,'Setup → '+name,()=>{setup();hit(key,p)},[[' ',5],...titleMenu])
route(30,'Confirm Title',()=>{setup();hit('T',8)},[['Y']])
route(31,'Replace from Setup',()=>{savedTitle();hit('S',5);hit(enter,8)},[['N',5],...titleMenu])
function liveSetup(){free();hit('S',14)}
function changed(){liveSetup();hit('6',16);hit('1',16);hit(enter,15)}
route(32,'Restart match',()=>{liveSetup();hit('N',8)},[['N',14],...titleMenu])
route(33,'Restart after blind change',()=>{changed();hit(enter,8)},[['N',14],...titleMenu])
route(34,'New match setup',changed,titleMenu)
route(43,'Free play decision',free,shortcut)
route(44,'Live Setup',liveSetup,titleMenu)
function flop(){
 boot();replayDeal(m,checkedFlop);hit(' ',2);hit('C',77)
}
route(47,'Outs',()=>{flop();hit('O',40)},[[' ',77],...shortcut])
route(48,'Multi-page Outs',()=>{
 flop()
 parseCards('Kc Tc Ac 9s Jc 8d').forEach((c,i)=>m.writeMemory(i<2?symbols.h+i:symbols.board+i-2,c))
 m.writeMemory(symbols.street,4);hit('O',41);hit('2',41)
},[[' ',77],...shortcut])

function fold(){free();hit('F',9)}
function finish(start,win,mode){
 start();stageMatchPoint(m,symbols,win);hit('C',mode)
}
const winFree=()=>finish(free,true,9)
route(49,'Free hand paid',fold,shortcut)
route(50,'Free match won',winFree,shortcut)
route(51,'Free match lost',()=>finish(free,false,9),shortcut)
sideScreens(52,'Free decision',free,'decision')
sideScreens(58,'Free match won',winFree,'payout')
sideScreens(58,'Free hand paid',fold,'payout')

function event(){competition(1);hit(enter,33)}
function blind(){competition(6);hit(enter,26)}
function league(){standings();hit(enter,33)}
for(const [i,name,start,pause,paid] of [
 [66,'Event',event,23,31],[70,'Flying Blind',blind,23,32],[74,'League',league,45,31]
]){
 const paused=()=>{start();hit('S',pause)}
 route(i,name+' decision',start,shortcut)
 route(i+1,name+' between hands',()=>{start();hit('F',paid)},shortcut)
 route(i+2,name+' pause',paused,titleMenu)
 route(i+3,name+' quit confirmation',()=>{paused();hit('X',8)},[['N',pause],...titleMenu])
}
const roundWon=()=>finish(event,true,30)
function opponent(){roundWon();hit(' ',25)}
route(78,'Intermediate win',roundWon,shortcut)
route(79,'Next opponent',opponent,titleMenu)
route(80,'End run',()=>{opponent();hit('X',8)},[['N',25],...titleMenu])
sideScreens(81,'Intermediate win',roundWon,'payout')
route(90,'Final event win',()=>finish(blind,true,30),shortcut)
sideScreens(93,'Event elimination',finishedEvent,'payout')
const lostFixture=()=>finish(league,false,48)
route(101,'Fixture lost',lostFixture,shortcut)
route(102,'Fixture won',()=>finish(league,true,48),shortcut)
sideScreens(103,'Fixture lost',lostFixture,'payout')
function season(results,mode){
 standings()
 const saved=m.saved.slice()
 saved.set(results,saveOffsets.season)
 boot(saved);hit('G',21);hit('9',mode)
}
function lastFixture(result){
 season(lastRound[result],43)
 replayDeal(m,lastRound.seed);hit(enter,33)
 stageMatchPoint(m,symbols,result==='cpuOnly');hit('C',48)
 assert.equal(m.saved[saveOffsets.season+8],Number(result!=='cpuOnly'))
}
function finalTable(result='sole'){lastFixture(result);hit(' ',46)}
route(111,'Bye',()=>season([4],47),shortcut)
for(const [i,result] of ['shared','cpuOnly','sole'].entries()){
 route(112+i,'Final standings '+result,()=>finalTable(result),shortcut)
}
for(const [i,name,start] of [[115,'Event',event],[132,'League',league]]){
 sideScreens(i,name+' decision',start,'decision')
 route(i+6,name+' typed raise',()=>{start();hit('R',3);hit('N',4)},[[' ',3],...shortcut])
 route(i+7,name+' summary',()=>summary(start),back)
 route(i+8,name+' resumed',()=>{summary(start);hit(enter,33)},shortcut)
 sideScreens(i+9,name+' hand paid',()=>{start();hit('F',31)},'payout')
}
route(149,'Last fixture, season won',()=>lastFixture('sole'),shortcut)
route(150,'Final fixtures',()=>{finalTable();hit('F',44)},shortcut)
route(151,'Replace completed season',()=>{finalTable();hit('N',8)},[['N',46],...shortcut])
route(152,'Fold → Achievements → Trophies',()=>{fold();hit('A',49);hit('T',50)},shortcut)
route(153,'Deal again',()=>{fold();hit(' ',[2,9,11,12,13])},shortcut)
route(154,'New match',()=>{winFree();hit(' ',2)},shortcut)
route(155,'All-in raise confirmed',()=>{free();hit('R',3);hit('A',3);hit(enter,9)},shortcut)
route(156,'Restarted',()=>{liveSetup();hit('N',8);hit('Y',2)},shortcut)
for(const [i,id,cancel] of [[157,1,false],[158,9,false],[159,9,true]]){
 route(i,cancel?'Cancel League replacement':'Switch to '+(id===9?'League':'event'),()=>{
  liveSetup();hit('G',21);hit(String(id),id===9?42:22)
  if(id===9)hit(enter,43)
  hit(enter,8)
  if(cancel){hit('N',43);hit(' ',21);hit(' ',14)}
  else hit('Y',33)
 },cancel?titleMenu:shortcut)
}
route(160,'Replace save with free play',()=>{savedTitle();hit('S',5);hit(enter,8);hit('Y',2)},shortcut)
route(161,'Fixture before bye',()=>{
 season([3],43);hit(enter,33);stageMatchPoint(m,symbols,true);hit('C',48);hit(' ',47)
},shortcut)
route(162,'Simulated bye',()=>{season([4],47);hit(enter,43)},shortcut)

// Exercise every table keyboard, including the extra Outs button. Stage
// wager conditions while Help is open, then let the game draw the decision.
for(const [name,start,modes] of [
 ['Free',free,[2,12,11,13]],['Event',event,[33,34,35,36]],['Flying Blind',blind,[26,27,28,29]]
]){
 for(const [i,mode] of modes.entries()){
  for(const outs of name==='Flying Blind'?[false]:[false,true]){
   const action=['call','facing all-in','check or raise','check or bet'][i]
   route(null,name+' '+action+(outs?' with Outs':''),()=>{
    start();hit('H',19)
    if(outs){
     parseCards('Kc Tc Ac 9s Jc').forEach((c,j)=>m.writeMemory(j<2?symbols.h+j:symbols.board+j-2,c))
     m.writeMemory(symbols.street,3);m.writeMemory(symbols.stage,1);m.writeMemory(symbols.visibleBoard,3)
    }
    for(const [a,value] of [[symbols.price,i<2?10:0],[symbols.high,i===3?0:20],[symbols.ceiling,i===1?20:2000]]){
     m.writeMemory(a,value&255);m.writeMemory(a+1,value>>8)
    }
    hit(' ',outs?mode+64:mode)
   },shortcut)
  }
 }
}
route(null,'Spectrum tape menu',()=>{boot(undefined,false);hit('D',52)},back,['keyboard'])

test('All issue #2 cases, base prompts and Outs variants have a verified exit',()=>{
 for(let i=1;i<=162;i++){
  assert(cases.has(i+' keyboard'),'Missing keyboard route '+i)
  if(i!==17&&i!==18)assert(cases.has(i+' touch'),'Missing touch route '+i)
 }
 for(let i=1;i<=57;i++)assert(prompts.has(i),'Missing prompt '+i)
 for(const p of [66,75,76,77,97,98,99,100])assert(prompts.has(p),'Missing Outs variant '+p)
})

test('Title hints remain legible alongside the existing keys',()=>{
 free()
 for(const [x,caption] of [[56,'L RECORDS'],[100,'G GRAPH'],[136,'H HELP'],[166,'Z TITLE']])label(x,185,caption,1)
 hit('R',3);label(115,177,'Z TITLE',1)
 setup();hit('6',16);label(115,177,'Z TITLE',1)
 boot();hit('L',10);label(72,184,'Z TITLE',1);label(156,184,'T TROPHIES',1);label(201,184,'SPACE BACK',1)
 hit('A',49);label(136,177,'Z TITLE');hit('T',50);label(136,177,'Z TITLE')
 boot();hit('G',21);label(64,177,'SPACE  SETUP      Z  TITLE')
 results();label(90,177,'G GRAPH   Z TITLE',1)
 standings();label(120,176,'Z TITLE');label(184,176,'SPACE MODES')
 hit('F',44);label(115,177,'Z TITLE',1)
})

test('Back from awards and unrelated Records keys never start a game',()=>{
 boot();const before=m.saved.slice()
 hit('L',10)
 for(const key of 'BCDEFGHIJKLMNOPQRSUVWXY0123456789')hit(key,10)
 hit('A',49);hit('T',50);hit(' ',49);hit(' ',10);hit(' ',1)
 assert.deepEqual(m.saved,before)
 setup();hit('2',6);hit('Z',6);hit(enter,5);label(84,16,'Z')
})

test('Cancelling from nested Trophies restores the selection and pauses the clock',()=>{
 setup();hit('D',5);hit(enter,2)
 for(let i=0;i<110;i++)m.frame()
 hit('L',7);hit('A',49);hit('T',50);hit('4',50)
 const screen=m.screen.slice(),saved=m.saved.slice()
 hit('Z',8)
 for(let i=0;i<550;i++)m.frame()
 hit('N',50);assert.deepEqual(m.screen,screen)
 hit(' ',49);hit(' ',7);hit(' ',2)
 assert.deepEqual(m.saved,saved)
 checkRemainingTime()
})

test('Leaving a paid round resumes the next opponent without a second payout',()=>{
 roundWon()
 const saved=m.saved.slice()
 hit('Z',8);hit('N',30);hit('Z',8);hit('Y',56)
 assert.deepEqual(m.saved,saved)
 hit(' ',57);label(176,16,'ROUND 2');hit(enter,33)
 assert.deepEqual(m.saved,saved)
})

test('Cancelling Title never repeats a trophy presentation or an award',()=>{
 for(const [start,mode] of [[()=>finish(blind,true,30),24],[()=>lastFixture('sole'),46]]){
  start()
  const saved=m.saved.slice()
  assert(presentation(m,()=>hit(' ',mode)).length>0)
  hit('Z',8)
  assert.equal(presentation(m,()=>hit('N',mode)).length,0)
  hit('Z',8);hit('Y',1)
  assert.deepEqual(m.saved,saved)
 }
})

test('Cancelling Title returns control even in the final six ticks of a bet',()=>{
 setup();hit('D',5);hit(enter,2)
 const elapsed=hit('R',3)
 // The decision has 500 frames. Leave seven including the scan for Z.
 for(let i=elapsed;i<493;i++)m.frame()
 hit('Z',8)
 const saved=m.saved.slice()
 hit('N',3)
 for(let i=0;i<5;i++)m.frame()
 assert.equal(prompt(),3,'A redraw consumed decision time')
 assert.deepEqual(m.saved,saved)
 m.frame()
 assert.notEqual(prompt(),3,'Cancelling gave extra decision time')
 until(9,140)
})
