// Cards are encoded as suit * 13 + rank. Generate Kev's ordered classes
// from rank multisets, including the ten possible straight masks.
export const prime=[2,3,5,7,11,13,17,19,23,29,31,37,41]
const mask=[],suit=[],p=[]
for(let i=0;i<52;i++){mask.push(1<<(i%13));suit.push(1<<(i/13|0));p.push(prime[i%13])}
export const windows=[4111,...Array.from({length:9},(_,i)=>31<<i)]
const unique=new Uint16Array(8192), flush=new Uint16Array(8192), duplicates=new Map()
export const groups=[null]
const classes=[]
function enumerate(hand=[],last=12){
 if(hand.length<5){
  for(let i=last;i>=0;i--)if(hand[hand.length-4]!==i)enumerate([...hand,i],i)
  return
 }
 const bits=hand.reduce((a,r)=>a|1<<r,0),prod=hand.reduce((a,r)=>a*prime[r],1)
 const count=Array(13).fill(0)
 for(const r of hand)count[r]++
 const list=[...new Set(hand)].sort((a,b)=>count[b]-count[a]||b-a)
 const shape=list.map(r=>count[r]).join(''),straight=windows.indexOf(bits)
 const push=(cat,table)=>classes.push({cat,table,bits,prod,tie:straight<0?list:[straight+3]})
 if(list.length===5){
  push(straight<0?3:0,flush);push(straight<0?8:4,unique)
 }else push({'41':1,'32':2,'311':5,'221':6,'2111':7}[shape],null)
}
enumerate()
classes.sort((a,b)=>{
 if(a.cat!==b.cat)return a.cat-b.cat
 for(let i=0;i<a.tie.length;i++)if(a.tie[i]!==b.tie[i])return b.tie[i]-a.tie[i]
 return 0
})
for(const {bits,prod,table,tie} of classes){
 if(table)table[bits]=groups.length
 else duplicates.set(prod,groups.length)
 groups.push(tie)
}
classes.length=0
export function initBanks(banks){
 banks[0].set(new Uint8Array(unique.buffer));banks[1].set(new Uint8Array(flush.buffer))
 const data=[new DataView(banks[3].buffer),new DataView(banks[4].buffer)]
 let i=0
 for(const [k,v] of [...duplicates].sort((a,b)=>a[0]-b[0])){
  const dv=data[i/2444|0],o=(i%2444)*6
  dv.setUint32(o,k,true);dv.setUint16(o+4,v,true);i++
 }
 if(i!==4888||groups.length!==7463)throw Error('Incomplete hand table')
}
export function five(a,b,c,d,e){
 const m=mask[a]|mask[b]|mask[c]|mask[d]|mask[e]
 if(suit[a]&suit[b]&suit[c]&suit[d]&suit[e])return flush[m]
 return unique[m]||duplicates.get(p[a]*p[b]*p[c]*p[d]*p[e])
}
export const subsets={}
for(let n=5;n<=7;n++){
 const list=subsets[n]=[]
 for(let a=0;a<n-4;a++)for(let b=a+1;b<n-3;b++)for(let c=b+1;c<n-2;c++)
 for(let d=c+1;d<n-1;d++)for(let e=d+1;e<n;e++)list.push([a,b,c,d,e])
}
export function best(h){
 let v=7463
 const sets=subsets[h.length]
 for(let i=0;i<sets.length;i++){
  const s=sets[i],x=five(h[s[0]],h[s[1]],h[s[2]],h[s[3]],h[s[4]])
  if(x<v)v=x
 }
 return v
}
