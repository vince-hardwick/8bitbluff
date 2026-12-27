// Enumerate heads-up showdowns. Permuting suits never changes the winner.
// Visit one ordering of the four suit masks and count its permutations.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {best} from './kev.js'

const cards=Array.from({length:52},(_,i)=>i)
const bit=cards.map(i=>1<<(i%13))
const suit=cards.map(i=>Math.floor(i/13))
const rankKey=cards.map(i=>5**(i%13)) // one base-5 digit per rank count
const ranks=new Map(),flush=new Uint16Array(8192)
for(let mask=0;mask<8192;mask++){
 const suited=cards.slice(0,13).filter(i=>mask&bit[i])
 if(suited.length>=5&&suited.length<=7)flush[mask]=best(suited)
}

// For a given rank multiset the best non-flush score is independent of
// suit. Cycling through four suits avoids flushes even with seven cards.
function mixed(key){
 const hand=[]
 for(let i=0,digits=key;digits;i++,digits=Math.floor(digits/5))
  for(let j=digits%5;j--;)hand.push(i+13*(hand.length%4))
 // Equal ranks take consecutive suits and therefore distinct cards.
 const value=best(hand)
 ranks.set(key,value)
 return value
}
// Same seven strength groups for the build and the Z80's later streets.
function starting(a,b){
 if(a===b)return a>=8?6:a>=5?5:4
 if(a===12)return b>=10?6:b>=7?5:4
 if(a>=10&&b>=9)return 5
 if(a>=9&&b>=8)return 4
 if(a===11||b>=7)return 3
 if(a-b===1||a===10||b>=5)return 2
 return (a>=7||a-b<=3)?1:0
}
const holdings=[]
for(let a=0;a<52;a++)for(let b=0;b<a;b++){
 const high=Math.max(a%13,b%13),low=Math.min(a%13,b%13)
 const id=suit[a]===suit[b]?13*high+low:13*low+high
 const base=starting(high,low)
 const tier=base+(base<5&&suit[a]===suit[b]?1:0)
 holdings.push({a,b,id,key:rankKey[a]+rankKey[b],tier})
}
const totals=Array.from({length:169},()=>({wins:0,ties:0,total:0,points:Array(7).fill(0)}))
const sorted=new Uint32Array(1081) // choose 2 of the remaining 47
// One histogram per physical card and one for all hands on this board.
const all=52*7
const seen=new Int32Array(all+7),equal=new Int32Array(all+7)
function count(hist,{a,b,tier}){
 hist[a*7+tier]++;hist[b*7+tier]++;hist[all+tier]++
}
function board(masks,multiple){
 let key=0,n=0
 for(const c of cards)if(masks[suit[c]]&bit[c])key+=rankKey[c]
 for(let i=0;i<holdings.length;i++){
  const {a,b,key:extra}=holdings[i]
  if((masks[suit[a]]&bit[a])||(masks[suit[b]]&bit[b]))continue
  const k=key+extra
  let score=ranks.get(k)??mixed(k)
  masks[suit[a]]|=bit[a]
  masks[suit[b]]|=bit[b]
  for(let s=0;s<4;s++){
   const f=flush[masks[s]]
   if(f&&f<score)score=f
  }
  masks[suit[a]]^=bit[a]
  masks[suit[b]]^=bit[b]
  // High Kev numbers are weaker. Sort weak to strong, hands tied together.
  sorted[n++]=((7463-score)<<11)|i
 }
 assert.equal(n,sorted.length)
 sorted.sort()
 seen.fill(0)
 for(let first=0,last;first<n;first=last){
  equal.fill(0)
  last=first
  while(last<n&&(sorted[last]>>11)===(sorted[first]>>11)){
   count(equal,holdings[sorted[last++]&2047])
  }
  for(let j=first;j<last;j++){
   const {a,b,id,tier}=holdings[sorted[j]&2047],row=totals[id]
   // Exclude hands sharing either card. The current holding was
   // subtracted twice from its tie group, so add it back once.
   for(let t=0;t<7;t++){
    const wins=seen[all+t]-seen[a*7+t]-seen[b*7+t]
    const ties=equal[all+t]-equal[a*7+t]-equal[b*7+t]+(t===tier)
    row.wins+=multiple*wins
    row.ties+=multiple*ties
    row.points[t]+=multiple*(2*wins+ties)
   }
   row.total+=multiple*990 // C(45,2) opponent hands after the board and our cards
  }
  for(let j=first;j<last;j++){
   count(seen,holdings[sorted[j]&2047])
  }
 }
}

const masks=[0,0,0,0]
function deal(start,left){
 if(!left){
  if(masks[0]<masks[1]||masks[1]<masks[2]||masks[2]<masks[3])return
  // Of the 4! suit permutations, swapping equal masks changes nothing.
  let copies=24,run=1
  for(let i=1;i<4;i++){
   if(masks[i]===masks[i-1])copies/=++run
   else run=1
  }
  board(masks,copies)
  return
 }
 for(let c=start;c<=52-left;c++){
  masks[suit[c]]|=bit[c]
  deal(c+1,left-1)
  masks[suit[c]]^=bit[c]
 }
}
deal(0,5)
// C(19,7) rank multisets minus those with five or more of one rank.
assert.equal(ranks.size,49205,'Missing seven-card rank patterns')
for(const [i,row] of totals.entries()){
 const hands=holdings.filter(h=>h.id===i)
 const {a,b}=hands[0]
 row.wins/=hands.length
 row.ties/=hands.length
 row.total/=hands.length
 row.points=row.points.map(x=>x/hands.length)
 // Opposing hands compatible with a particular holding, times C(48,5).
 row.deals=Array(7).fill(0)
 for(const h of holdings)if(h.a!==a&&h.a!==b&&h.b!==a&&h.b!==b)row.deals[h.tier]+=1712304
 assert.equal(row.deals.reduce((x,y)=>x+y),row.total)
 assert(row.points.every((p,t)=>Number.isInteger(p)&&p>=0&&p<=2*row.deals[t]))
}
// Match pairIndex in the native range model. Each rank takes four bits.
const tiers=Array(0xcd).fill(0)
for(let i=0;i<13;i++)for(let j=0;j<=i;j++)tiers[16*i+j]=tiers[16*j+i]=starting(i,j)
fs.writeFileSync('build/strength.h','static const u8 starting[205]={'+tiers.join(',')+'};\n')
fs.writeFileSync('build/preflop.json',JSON.stringify(totals))
