// Optional CLI. Send only counts, states and numbered thread aliases.
import {readFile} from 'node:fs/promises'
import {parse,analyze} from './core.mjs'
const [path,option]=process.argv.slice(2)
if(!path)throw Error('Usage: node investigate.mjs capture.txt [--mistral]')
const frames=parse(await readFile(path,'utf8'))
const scans=frames.map(f=>analyze(f))
const first=scans.findIndex(a=>a.loops.size)
const index=first<0?frames.length-1:first
const f=frames[index],a=scans[index]
const alias=id=>'T'+(1+f.rows.findIndex(r=>r.id===id))
const evidence={
 sample:index+1,
 total:frames.length,
 cycleCandidates:a.cycles.map(c=>c.map(alias)),
 unresolved:a.unresolved.length,
 dependencies:a.edges.filter(e=>a.loops.has(e.from)||a.upstream.has(e.from)).map(e=>{
 const r=f.rows.find(row=>row.id===e.from)
 return {thread:alias(e.from),line:r.line,state:r.state,meaning:({SEND:'waiting for message acceptance by',REPLY:'waiting for a reply from',MUTEX:'waiting for mutex owned by'})[r.state],target:alias(e.to),inferred:e.inferred}
 }),
 peakUpstream:Math.max(...scans.map(scan=>scan.upstream.size))
}
console.log(JSON.stringify(evidence,null,2))
if(option==='--mistral'){
 if(!process.env.MISTRAL_API_KEY)throw Error('Set MISTRAL_API_KEY in your environment.')
 const response=await fetch('https://api.mistral.ai/v1/chat/completions',{
 method:'POST',headers:{Authorization:'Bearer '+process.env.MISTRAL_API_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({model:'mistral-small-latest',temperature:0,max_tokens:260,messages:[
 {role:'system',content:'You assist a QNX 8.0 engineer. Explain the first candidate cycle in 80 words or fewer. Cite numbered source lines and aliases. SEND waits for acceptance, REPLY for reply. IPC targets are inferred from a single visible thread per PID. Snapshots are non-atomic. Do not claim deadlock, timing or causality. Use each meaning verbatim. Never describe a waiting thread as issuing a reply. Only explain observed dependencies. Do not provide commands, suggestions, references or citations other than source line numbers. If cycles are empty state only that evidence is insufficient.'},
 {role:'user',content:JSON.stringify(evidence)}]}),signal:AbortSignal.timeout(20000)})
 if(!response.ok)throw Error('Mistral HTTP '+response.status)
 const explanation=(await response.json()).choices[0].message.content
 if(/(?:issues?|sends?|sending|issued) (?:a )?reply|pidin|`|https?:|\[\d+\]/i.test(explanation))console.log('Model included external instructions or references. Use the structured evidence above.')
 else console.log('\nModel interpretation • verify against original rows\n'+explanation)
}
