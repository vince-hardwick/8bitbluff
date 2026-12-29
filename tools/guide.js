// The hand examples take one 256-byte page in bank 7, then two
// pages each for the remaining tabs. The Spectrum draws the cards.
import {faces} from './tiles.js'
import {five} from './kev.js'

const hands=[
 ['As Ks Qs Js Ts','10 TO ACE IN ONE SUIT'],
 ['9h 8h 7h 6h 5h','5 IN A ROW, ONE SUIT'],
 ['Qc Qd Qs Qh 5c','4 OF ONE RANK'],
 ['8s 8h 8d Kc Kh','THREE + A PAIR'],
 ['Ad Jd 9d 5d 3d','5 OF ONE SUIT'],
 ['Th 9c 8d 7s 6h','5 IN A ROW'],
 ['7s 7d 7c Ah 4s','3 OF ONE RANK'],
 ['Ks Kh 5c 5d 9s','TWO DIFFERENT PAIRS'],
 ['Jd Jc As 8h 3c','2 OF ONE RANK'],
 ['Ah Qc 9s 6d 2h','NO PAIR OR BETTER']
]
const gold=70,cyan=69,white=71,grey=7,green=68,small=128
// Pixel x, scanline, attribute and string. Bit 7 selects the small face.
// Keep a colour change in its own ULA cell, even in a proportional run.
const ties=[
 [15,9,gold,'HIGH   A K Q J 10 9 8 7 6 5 4 3 2   LOW'],
 [15,17,white,'ALL SUITS ARE EQUAL.'],
 [15,25,white,'BEST 5 OF 7. USE 0-2 HOLE CARDS.'],
 [15,40,cyan,'SAME HAND TYPE?'],
 [15,49,white,'HIGHER MATCHING RANKS WIN.'],
 [15,59,white,'TWO PAIR? HIGH PAIR THEN LOW.'],
 [15,69,white,'FULL HOUSE? THREE THEN PAIR.'],
 [15,79,white,'FLUSH OR HIGH CARD? GO HIGH TO LOW.'],
 [15,96,cyan,'STILL TIED? CHECK KICKERS'],
 [15,106,white,'COMPARE SIDE CARDS HIGH TO LOW.'],
 [15,120,white,'YOU   Q Q A 9 5'],[65,120,112,'A'],[140,120,gold,'ACE BEATS KING'],
 [15,128,grey,'CPU   Q Q K 9 5'],[140,128,green,'YOU WIN'],
 [15,144,cyan,'STRAIGHTS GO BY TOP CARD'],
 [15,153,white,'ACES CAN BE HIGH OR LOW.'],
 [15,161,white,'6 5 4 3 2 BEATS 5 4 3 2 A'],
 [15,169,gold,'SAME BEST FIVE? SPLIT POT.']
]
const play=[
 [15,16,gold,'G MODES'],[87,17,small+gold,'SETUP D TIMER. AUTO CHECK OR FOLD'],
 [15,28,white,'WIN ALL CHIPS. PLAY THE BEST FIVE'],
 [15,37,white,'FROM YOUR CARDS AND THE BOARD.'],
 [15,46,white,'D = DEALER. POSTS SMALL BLIND'],
 [15,55,white,'AND ACTS FIRST PREFLOP.'],
 [15,72,cyan,'C CHECK OR CALL'],[139,72,cyan,'F FOLD'],
 [15,81,cyan,'R BET OR RAISE'],[139,81,cyan,'A MAX BET'],
 [15,90,small+cyan,'1=1/3 2=1/2 3=3/4 P=POT'],
 [15,104,gold,'B ODDS  O OUTS ON FLOP OR TURN'],
 [15,113,white,'UNSEEN = DECK + CPU HAND'],
 [15,122,white,'RIVER EXACT AT 990 DEALS.'],
 [15,131,white,'AN OUT CAN STILL LOSE.'],
 [15,140,white,'BAD BEAT? THE FAVOURITE LOST AFTER'],
 [15,149,white,'GOING ALL IN OR ON THE RIVER.'],
 [15,169,small+grey,'S SETUP/EVENT  M MUSIC  L RECORDS  G GRAPH  Z TITLE']
]
export function writeGuide(bank){
 const caps=[1,10,166,322,1599,1609,2467,3325,6185,7462]
 let spare=0
 function store(tab,bytes){
  const capacity=tab?512:256
  if(bytes.length>capacity)throw Error('Help tab exceeds '+capacity+' bytes: '+tab+' ('+bytes.length+')')
  spare+=capacity-bytes.length
  bank.set(bytes,tab?0x1f00+tab*512:0x2000)
 }
 function label(s,width,attr){
  const face=faces[(attr&small)?1:0]
  const pixels=[...s].reduce((n,c)=>n+face[(c.charCodeAt(0)-32)*8],0)
  if(pixels>width||/[^A-Z0-9 ,.?'=+\x2f-]/.test(s))throw Error('Invalid Help text: '+s)
  return [...Buffer.from(s),0]
 }
 if(hands.length!==caps.length)throw Error('Missing hand example')
 store(0,hands.flatMap(([example,caption],i)=>{
  const cards=example.split(' ').map(c=>{
   if(!/^[2-9TJQKA][shcd]$/.test(c))throw Error('Invalid example card: '+c)
   return 13*'shcd'.indexOf(c[1])+'23456789TJQKA'.indexOf(c[0])
  })
  const score=five(...cards)
  if(cards.length!==5||new Set(cards).size!==5||!(score>(caps[i-1]||0)&&score<=caps[i]))
   throw Error('Wrong hand example: '+example)
  return [...cards,...label(caption,105,small)]
 }))
 for(const [i,rows] of [ties,play].entries()){
  const bytes=[]
  for(const [x,y,attr,s] of rows){
   if(y<8||y>169||x<0||x>=255)throw Error('Invalid Help row')
   bytes.push(x,y,attr,...label(s,256-x,attr))
  }
  store(i+1,[...bytes,255])
 }
 return spare
}
