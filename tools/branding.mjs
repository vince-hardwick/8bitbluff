import {readFileSync} from 'node:fs'
import {addr} from './tiles.js'

// The row below the title strip is shared by fixed RAM and the table template.
export const branding=readFileSync('art/branding.scr')
export const header=Array.from({length:16},(_,x)=>[
 branding[6144+5*32+x]||15,Array.from({length:8},(_,y)=>branding[addr(x,40+y)])
])
