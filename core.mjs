// QNX SDP 8.0 pidin default columns. Preserve original rows for inspection.
export function parse(text) {
  if(text.length>4e6) throw Error('Choose a capture under 4 MB.')
  const frames=[]
  let frame, header=false
  function start(time){
    if(frames.length>=300) throw Error('Select up to 300 snapshots.')
    frame={time,rows:[],skipped:[]}
    frames.push(frame)
    header=false
  }
  for(const [i,line] of text.split(/\r?\n/).entries()){
    const s=line.trim()
    if(!s) continue
    if(s.startsWith('@@')) {start(s.slice(2).trim()||String(frames.length));continue}
    if(s.startsWith('#')) continue
    if(!frame) start('1')
    if(/^pid\s+tid\s+/i.test(s)){
      if(header||frame.rows.length) start(String(frames.length+1))
      header=true; continue
    }
    const m=s.match(/^(\d+)\s+(\d+)\s+(.+?)\s+(\d+[a-zA-Z+*]*)\s+([A-Z][A-Z0-9_]*)(?:\s+(.*))?$/)
    if(!m){frame.skipped.push(i+1);continue}
    const [,pid,tid,name,prio,state,blocked='']=m
    const id=pid+'-'+tid
    if(frame.rows.some(r=>r.id===id)) throw Error('Duplicate thread on line '+(i+1)+'. Separate snapshots with @@ labels.')
    if(frame.rows.length>=600) throw Error('Limit each snapshot to 600 threads.')
    frame.rows.push({id,pid,tid,name,prio,state,blocked,line:i+1,raw:line})
  }
  if(!frames.length||frames.some(f=>!f.rows.length)) throw Error('No pidin rows in a snapshot. Use pid tid name prio STATE Blocked.')
  return frames
}
export function analyze(frame,omit=''){
  const {rows}=frame
  const edges=[], unresolved=[]
  const byPID=new Map()
  for(const r of rows){
    if(!byPID.has(r.pid)) byPID.set(r.pid,[])
    byPID.get(r.pid).push(r)
  }
  for(const r of rows){
    if(r.id===omit) continue
    let target, inferred=false
    if(['SEND','REPLY'].includes(r.state)){
      const candidates=/^\d+$/.test(r.blocked)&&byPID.get(r.blocked)
      if(candidates?.length===1){target=candidates[0];inferred=true}
    } else if(r.state==='MUTEX'){
      const owner=r.blocked.match(/^(\d+-\d+)(?:\s+#\d+)?$/)
      if(owner) target=rows.find(t=>t.id===owner[1])
    } else continue
    if(target) edges.push({from:r.id,to:target.id,inferred})
    else unresolved.push(r.id)
  }
  const next=new Map(edges.map(e=>[e.from,e.to]))
  const loops=new Set(),upstream=new Set(),cycles=[]
  for(const r of rows){
    let id=r.id
    const path=[]
    while(id&&!path.includes(id)&&!loops.has(id)&&!upstream.has(id)){
      path.push(id);id=next.get(id)
    }
    if(!id) continue
    if(path.includes(id)){
      const cycle=path.splice(path.indexOf(id))
      cycles.push(cycle)
      cycle.forEach(k=>loops.add(k))
    }
    path.forEach(k=>upstream.add(k))
  }
  return {edges,loops,upstream,cycles,unresolved}
}
