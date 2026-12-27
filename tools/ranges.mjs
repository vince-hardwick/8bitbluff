// Keep the native street model and build-time opening ranges in step.
// Columns run from air to premium. The eighth column pads the Z80 rows.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const evidence=[
 [ 0, 0, 0, 0, 0, 0, 0,0],
 [ 0, 0, 0, 0,-1,-2,-2,0],
 [-3,-1, 0, 1, 1, 0, 0,0],
 [-4,-2,-1, 1, 2, 1, 1,0],
 [-2,-1, 0, 1, 1, 2, 2,0],
 [-3,-2,-1, 0, 1, 3, 3,0],
 [-4,-3,-2, 0, 1, 3, 4,0]
]
const scale=[1,1,2,3,4,6,8,11,16,23,32,45,64,90,128]
const cArray=a=>'{'+a.join(',')+'}'
fs.writeFileSync('build/ranges.h',
 'static const i8 evidence[7][8]='+cArray(evidence.map(cArray))+';\n'+
 'static const u8 scale[]='+cArray(scale)+';\n')

// No action and check each have one range. Each call and raise size
// has three alternatives, ordered by the player's observed tendencies.
const ranges=evidence.flatMap((line,i)=>{
 const steps=i<2?[0]:i<4?[-1,0,1]:[-2,0,2]
 return steps.map(step=>line.slice(0,7).map((v,t)=>scale[7+v+(t<3?step:0)]))
})
const rows=JSON.parse(fs.readFileSync('build/preflop.json'))
const table=rows.flatMap(({wins,ties,total,points,deals})=>{
 const equity=ranges.map(weights=>{
  const weighted=counts=>counts.reduce((sum,n,t)=>sum+n*weights[t],0)
  return Math.round(50*weighted(points)/weighted(deals))
 })
 assert.equal(equity[0],Math.round((100*wins+50*ties)/total))
 return [Math.round(wins*100/total),Math.round(ties*100/total),...equity]
})
assert(table.every(n=>Number.isInteger(n)&&n>=0&&n<=100))
fs.writeFileSync('build/openings.bin',Buffer.from(table))
