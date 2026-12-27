// Independent baseline from https://numericana.com/answer/holdem.htm
// "Heads-up Preflop Probabilities", A to 2 on both axes, suited above
// the diagonal. SHA-256 of the 338 comma-separated win,tie percentages
// (three decimals, no spaces or trailing newline). No network at build time.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const rows=JSON.parse(fs.readFileSync('build/preflop.json'))
assert.equal(rows.length,169)
const figures=[]
for(const {wins,ties,total} of rows.toReversed()){
 assert.equal(total,2097572400)
 figures.push((100*wins/total).toFixed(3),(100*ties/total).toFixed(3))
}
assert.equal(createHash('sha256').update(figures.join(',')).digest('hex'),
 '9b92d8fe5d3731a76e5e53923d678bb52b1faa66ace4935afddb23690d04cd85')
console.log('169 classes agree with Numericana to 0.001 percentage point for wins and splits')
