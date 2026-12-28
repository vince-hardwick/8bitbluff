// Serve only the files shipped with the game, on the loopback interface.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types=new Map([
 ['index.html','text/html; charset=utf-8'], ['screen.css','text/css'],
 ['emulator.js','text/javascript'], ['8BitBluff.tap','application/octet-stream'],
 ['chip.png','image/png'], ['licenses.txt','text/plain; charset=utf-8']
])
const port=Number(process.env.PORT||8080)
createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 const file=path==='/'?'index.html':path.slice(1)
 if(!types.has(file)||!['GET','HEAD'].includes(req.method)){
  res.writeHead(404).end()
  return
 }
 try{
  const bytes=await readFile(new URL('../dist/'+file,import.meta.url))
  res.writeHead(200,{'Content-Type':types.get(file),'Content-Length':bytes.length,'Cache-Control':'no-store'})
  res.end(req.method==='HEAD'?undefined:bytes)
 }catch{
  res.writeHead(500).end('Build the game with npm run tape and npm run build.')
 }
}).listen(port,'127.0.0.1',()=>console.log('Play at http://127.0.0.1:'+port+'/'))
