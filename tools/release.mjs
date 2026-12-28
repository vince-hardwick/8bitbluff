import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const files=['8BitBluff.tap','licenses.txt']
const tracked=name=>readFileSync(new URL('../dist/'+name,import.meta.url))

// Only publish the independently built copy downloaded from the extended run.
export function publish({tag,sha,gh,read=readFileSync,checksums=text=>writeFileSync('SHA256SUMS.txt',text)}){
 const api=path=>JSON.parse(gh('api','repos/{owner}/{repo}/'+path))
 const heading=tracked('licenses.txt').toString().split('\n')[0].trim()
 if(!/^v[1-9]\d*$/.test(tag)||!heading.endsWith(' '+tag))throw Error('Wrong release version')
 if(api('branches/main').commit.sha!==sha)throw Error('Tag must point to the current main commit')
 function passingRun(event){
  const result=api('actions/workflows/regression.yml/runs?branch=main&event='+event+'&head_sha='+sha+'&per_page=1')
  const run=result.workflow_runs[0]
  if(!run||run.head_sha!==sha||run.head_branch!=='main'||run.event!==event||run.conclusion!=='success')
   throw Error('Missing successful regression for '+event+' at '+sha)
  return String(run.id)
 }
 passingRun('push')
 const extended=passingRun('workflow_dispatch')
 gh('run','download',extended,'--name','game-'+sha)
 let sums=''
 for(const name of files){
  const bytes=read(name)
  if(!bytes.equals(tracked(name)))throw Error('CI file differs from the tagged copy of '+name)
  sums+=createHash('sha256').update(bytes).digest('hex')+'  '+name+'\n'
 }
 checksums(sums)
 if(api('commits/refs/tags/'+tag).sha!==sha)throw Error('Tag moved since the release run started')
 gh('release','create',tag,...files,'SHA256SUMS.txt','--verify-tag','--latest',
  '--title','8-Bit Bluff '+tag,'--notes',
  'Free Texas Hold’em for the ZX Spectrum 128K. Virtual chips only. For adults aged 18 and over.\n\nDownload **8BitBluff.tap** and keep **licenses.txt** with it. The companion contains credits, permissions and library source. Use the 128K Tape Loader to start the game.\n\n[Play in your browser](https://spectrum-poker-128k.adroitjet512.chatgpt.site/)')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {GITHUB_REF_NAME:tag,GITHUB_SHA:sha}=process.env
 publish({tag,sha,gh:(...args)=>execFileSync('gh',args,{encoding:'utf8',stdio:['ignore','pipe','inherit']})})
}
