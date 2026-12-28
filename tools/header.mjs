// Fixed code can display the header whichever RAM bank is paged in.
import {header} from './branding.mjs'
console.log('static const u8 header[]={'+header.flat(2).join(',')+'};')
