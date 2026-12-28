// Exercise the same release command as a tag push, with GitHub responses
// supplied at the CLI boundary. No network access or publishing credentials.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {publish} from './tools/release.mjs'
const files=['8BitBluff.tap','licenses.txt']
const bytes=files.map(name=>readFileSync('dist/'+name))
const version=bytes[1].toString().split('\n')[0].split(' ').at(-1)
const sha='a'.repeat(40)
function attempt(change={}){
 const published=[]
 const gh=(cmd,...args)=>{
  if(cmd==='api'){
   const path=args[0]
   if(path.endsWith('/branches/main'))return JSON.stringify({commit:{sha:change.main??sha}})
   if(path.endsWith('/commits/refs/tags/'+version))return JSON.stringify({sha:change.tagCommit??sha})
   const event=new URL('https://github.com/'+path).searchParams.get('event')
   assert(['push','workflow_dispatch'].includes(event))
   const run={id:event==='push'?21:22,head_sha:sha,head_branch:'main',event,conclusion:'success',...change[event]}
   return JSON.stringify({workflow_runs:change.missing===event?[]:[run]})
  }
  if(cmd==='run'){
   assert.deepEqual(args.slice(0,2),['download','22'])
   assert(args.includes('game-'+sha))
   return
  }
  assert.equal(cmd,'release')
  published.push(args)
 }
 const read=name=>change.tamper===name?Buffer.from('damaged'):bytes[files.indexOf(name)]
 publish({tag:change.tag??version,sha,gh,read,checksums:text=>assert.match(text,/^[a-f0-9]{64}  8BitBluff\.tap\n[a-f0-9]{64}  licenses\.txt\n$/)})
 assert.equal(published.length,1)
 assert.deepEqual(published[0].slice(0,2),['create',version])
 for(const file of [...files,'SHA256SUMS.txt'])assert(published[0].includes(file))
 assert(published[0].includes('--verify-tag')&&published[0].includes('--latest'))
 assert(published[0][published[0].indexOf('--notes')+1].includes('[Play in your browser](https://www.8bitbluff.com/)'))
}
for(const event of ['push','workflow_dispatch']){
 for(const fault of [{head_sha:'b'.repeat(40)},{head_branch:'test'},{conclusion:'failure'},{conclusion:null}])
  assert.throws(()=>attempt({[event]:fault}),/regression/)
 assert.throws(()=>attempt({missing:event}),/regression/)
}
assert.throws(()=>attempt({main:'b'.repeat(40)}),/main/)
assert.throws(()=>attempt({tagCommit:'b'.repeat(40)}),/Tag moved/)
for(const tag of ['v99999','v1-rc','main'])assert.throws(()=>attempt({tag}),/version/)
for(const tamper of files)assert.throws(()=>attempt({tamper}),/differs/)
attempt()
console.log('Release requires two passing main runs, exact commit, version and matching CI files')
