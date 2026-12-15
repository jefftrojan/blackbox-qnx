import {rover} from './rover.mjs'
let vehicle=true,synthetic=null
import {parse,analyze} from './core.mjs'
const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const colors=['#98e5ce','#ffbd65','#ff7051']
let frames=[],results=[],idx=0,focus='',omit='',timer,ctx,sound=false,example=false
function load(text,name){
 const parsed=parse(text)
 stop();frames=parsed;results=frames.map(f=>analyze(f));example=!name;synthetic=example||/^# synthetic/im.test(text)?true:null;vehicle=example;$('mode').hidden=!example
 $('title').textContent=name||'Warehouse rover'
 $('kicker').textContent=synthetic?'INCIDENT  001   /   SYNTHETIC CAPTURE':'LOCAL CAPTURE   /   QNX PIDIN'
 $('range').max=frames.length-1
 $('ticks').innerHTML=results.map((a,i)=>'<button style="--c:'+colors[a.loops.size?2:0]+'" data-i="'+i+'">'+esc(frames[i].time)+'<br>'+a.loops.size+' in cycle</button>').join('')
 go(frames.length-1)
}
function pulse(){
 if(!sound)return
 const a=results[idx],notes=a.loops.size?[220,233,220,...Array(Math.min(6,a.upstream.size)).fill(147)]:[440,659]
 notes.forEach((hz,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.14
  o.frequency.value=hz;o.type='sine';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.32)
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.34)
 })
}
function go(i){
 idx=Math.max(0,Math.min(i,frames.length-1));omit=''
 focus=results[idx].cycles[0]?.[0]||frames[idx].rows[0].id
 draw();pulse()
}
function draw(){
 const f=frames[idx],a=omit?analyze(f,omit):results[idx],r=f.rows.find(x=>x.id===focus)
 const hue=id=>colors[a.loops.has(id)?2:a.upstream.has(id)?1:0]
 const h=Math.max(390,Math.ceil(f.rows.length/3)*170)
 const pos=new Map(f.rows.map((row,i)=>[row.id,[133+292*(Math.floor(i/2)%3),102+184*(i%2)+340*Math.floor(i/6)]]))
 $('graphTitle').textContent=vehicle?'01  SUBSYSTEMS':'01  WAIT GRAPH'
 const graph=$('graph')
 graph.setAttribute('viewBox','0 0 850 '+Math.max(h,...[...pos.values()].map(p=>p[1]+90)))
 let svg='<defs>'+colors.map((c,i)=>'<marker id="tip'+i+'" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="'+c+'"/></marker>').join('')+'</defs>'
 for(const e of a.edges){
  const [x,y]=pos.get(e.from),[u,v]=pos.get(e.to),c=hue(e.from)
  const dx=u-x,dy=v-y,s=Math.sign(dx),t=Math.sign(dy)
  let d
  if(!dx&&!dy)d='M'+x+' '+(y-47)+' c-85 -64 85 -64 45 0'
  else if(dx&&dy)d='M'+x+' '+(y+t*48)+' C'+x+' '+(y+t*98)+' '+u+' '+(v-t*98)+' '+u+' '+(v-t*51)
  else if(dx)d='M'+(x+s*104)+' '+(y-12*s)+' L'+(u-s*109)+' '+(v-12*s)
  else d='M'+(x+16*t)+' '+(y+t*48)+' L'+(u+16*t)+' '+(v-t*52)
  svg+='<path d="'+d+'" fill="none" stroke="'+c+'" opacity=".25" stroke-width="5"/><path class="wire" d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2" marker-end="url(#tip'+colors.indexOf(c)+')"/>'
 }
 for(const row of f.rows){
  const [x,y]=pos.get(row.id),c=hue(row.id),sel=row.id===focus
  svg+='<g tabindex="0" role="button" aria-label="'+esc(row.name)+' '+row.id+'" data-id="'+row.id+'" transform="translate('+x+' '+y+')"><rect x="-104" y="-47" width="208" height="94" rx="10" fill="'+(sel?'#29323a':'#161d23')+'" stroke="'+c+'" stroke-width="'+(sel?2.5:1)+'"/><circle cx="-84" cy="-25" r="4" fill="'+c+'"/><text x="-73" y="-20">'+row.id+' · '+esc(row.prio)+'</text><text class="name" x="-86" y="6">'+esc(row.name.split('/').pop().slice(0,18))+'</text><text x="-86" y="30" style="fill:'+c+'">'+(row.id===omit?'WAIT REMOVED':esc(row.state))+'</text></g>'
 }
 graph.innerHTML=vehicle?rover(f,a,focus,omit):svg
 $('mode').textContent=vehicle?'Wait graph':'Rover view'
 $('hint').textContent=vehicle?'Illustrative subsystem mapping':'Arrows point to the wait target'
 $('time').textContent=f.time;$('count').textContent=f.rows.length+' threads'
 $('index').textContent=(idx+1)+' / '+frames.length
 $('range').value=idx
 for(const b of $('ticks').children)b.classList.toggle('selected',+b.dataset.i===idx)
 const tick=$('ticks').children[idx];$('ticks').scrollLeft=tick.offsetLeft-$('ticks').offsetLeft-$('ticks').clientWidth/2+tick.clientWidth/2
 $('prev').disabled=idx===0;$('next').disabled=idx===frames.length-1
 $('flag').textContent=omit?'WHAT IF':a.loops.size?'ALERT':'SCAN'
 $('flag').style.color=colors[a.loops.size?2:0]
 $('phase').textContent=omit?'SIMULATION • ONE WAIT REMOVED':a.loops.size?'DOMINO  /  WAIT CHAIN':'SNAPSHOT ANALYSIS'
 $('finding').textContent=a.loops.size?a.loops.size+' in cycle · '+a.upstream.size+' upstream':'No cycle detected'
 const label=id=>f.rows.find(t=>t.id===id)?.name||id
 $('why').textContent=a.loops.size?a.cycles.map(ids=>[...ids,ids[0]].map(label).join(' → ')).join(' / ')+'. A possible circular wait. Confirm with repeated samples.':omit?'Removing this edge breaks the observed chain. This does not predict recovery on the target.':'No closed chain among resolved waits in this sample.'
 const edge=a.edges.find(e=>e.from===r.id)
 $('inspector').innerHTML='<b>'+esc(r.name)+'</b> &nbsp; <span class="tag">LINE '+r.line+'</span><pre>'+esc(r.raw.trim().replace(/\s+/g,' '))+'</pre>'+esc(edge?(edge.inferred?'PID points to ':'Mutex owner is ')+label(edge.to)+' ('+edge.to+').':a.unresolved.includes(r.id)?'No unique target in this sample.':r.state==='RECEIVE'?'Waiting on a channel, not a process.':r.id===omit?'Wait excluded from simulation.':'No outgoing wait modeled.')
 $('cut').textContent=omit?'↶ Restore original graph':'Simulate removing this wait'
 $('cut').disabled=!omit&&!edge
 $('note').textContent='IPC arrows infer a thread only for a single visible target thread. Snapshots are not atomic.'
 $('status').textContent=a.unresolved.length+' unresolved waits  /  '+f.skipped.length+' skipped lines  /  local analysis'
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶ Replay incident'}
$('play').onclick=()=>{
 if(timer)return stop()
 go(0);if(frames.length===1)return
 $('play').textContent='Ⅱ Pause replay'
 timer=setInterval(()=>{go(idx+1);if(idx===frames.length-1)stop()},1500)
}
$('mode').onclick=()=>{vehicle=!vehicle;draw()}
$('audio').onclick=()=>{ctx??=new AudioContext();ctx.resume();sound=!sound;$('audio').textContent='♪ Pulse '+(sound?'on':'off');$('audio').setAttribute('aria-pressed',sound);pulse()}
$('graph').onclick=e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(id){stop();focus=id;draw()}}
$('graph').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('graph').onclick(e);$('graph').querySelector('[data-id="'+focus+'"]').focus()}}
$('cut').onclick=()=>{stop();omit=omit?'':focus;draw()}
$('range').oninput=e=>{stop();go(+e.target.value)}
$('ticks').onclick=e=>{const b=e.target.closest('button');if(b){stop();go(+b.dataset.i)}}
$('prev').onclick=()=>{stop();go(idx-1)}
$('next').onclick=()=>{stop();go(idx+1)}
function modal(html){stop();$('body').innerHTML=html;$('modal').showModal()}
$('open').onclick=()=>{
 modal('<h2>Import pidin</h2><p>Drop a text file here or paste default QNX 8.0 pidin rows. Use repeated headers or @@ labels for a sequence. Data stays in this browser.</p><input type="file" id="file"><textarea id="paste" aria-label="pidin text" placeholder="pid tid name prio STATE Blocked"></textarea><p id="err"></p><button id="run" class="primary">Analyze capture</button>')
 let name='Pasted capture'
 async function read(file){if(!file)return;if(file.size>4000000){$('err').textContent='Choose a file under 4 MB.';return}name=file.name;$('paste').value=await file.text()}
 $('file').onchange=e=>read(e.target.files[0])
 $('body').ondragover=e=>e.preventDefault()
 $('body').ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])}
 $('run').onclick=()=>{try{load($('paste').value,name);$('modal').close()}catch(e){$('err').textContent=e.message}}
}
$('guide').onclick=()=>modal('<small>BLACKBOX / QUICK START</small><h2>Find the wait that closes the loop</h2><ol><li>Load the example and turn Pulse on. Replay the incident. Two clear tones change to a dissonant pattern when a cycle appears. Upstream threads add up to six low beats.</li><li>Switch to Wait graph and scrub to +40 ms. Follow the orange-red arrows between planner and map-cache. Amber threads later wait on that cycle.</li><li>Select planner and simulate removing its wait. Restore to compare. This changes only the graph.</li><li>Import a real capture or download the report.</li></ol><a href="tutorial.html">Open the QNX capture tutorial ↗</a>')
$('raw').onclick=()=>modal('<h2>Source rows</h2><pre>'+esc(frames[idx].rows.map(r=>r.line+'  '+r.raw).join('\n'))+'</pre>Skipped lines: '+frames[idx].skipped.join(', '))
$('save').onclick=()=>{
 const data={source:$('title').textContent,synthetic,scope:'Original snapshots only. IPC thread targets inferred. Cycles are candidates.',frames:frames.map((f,i)=>({...f,...results[i],loops:[...results[i].loops],upstream:[...results[i].upstream]}))}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='blackbox-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('demo').onclick=async()=>load(await (await fetch('examples/rover.pidin')).text())
$('demo').click()
