// Find the cheapest way to reconstruct the ULA bytes in address order.
// A literal is 1 + N bytes and a match is 1 + a 16-bit source address.
// A small dispatch penalty favours a long copy over many tiny matches.
// Overlap is intentional: copying from one byte back fills a blank run.
export function packPicture(screen,penalty){
 const size=screen.length,prev=new Int32Array(size).fill(-1),last=new Map()
 for(let i=0;i+2<size;i++){
  const key=screen[i]|screen[i+1]<<8|screen[i+2]<<16
  prev[i]=last.get(key)??-1
  last.set(key,i)
 }
 const cost=new Float64Array(size+1),steps=[]
 for(let i=size-1;i>=0;i--){
  const limit=Math.min(size-i,64)
  let length=2,source=-1
  for(let j=prev[i];j>=0&&length<limit;j=prev[j]){
   let n=3
   while(n<limit&&screen[i+n]===screen[j+n])n++
   if(n>length){length=n;source=j}
  }
  cost[i]=Infinity
  for(let n=1;n<=limit;n++){
   const match=n>=3&&n<=length
   const candidate=cost[i+n]+(match?3+1.7*penalty:1+n+penalty)
   if(candidate<cost[i]){
    cost[i]=candidate
    steps[i]={n,from:match?source:-1}
   }
  }
 }
 const data=[]
 for(let i=0;i<size;){
  const {n,from}=steps[i]
  data.push((from<0?0:128)+64-n)
  if(from<0)data.push(...screen.subarray(i,i+n))
  else data.push(from&255,0x40+(from>>8))
  i+=n
 }
 return Buffer.from([...data,127])
}
