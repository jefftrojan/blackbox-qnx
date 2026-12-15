// Original rover schematic. Positions belong only to the bundled example.
export function rover(frame,analysis,focus,omit){
 const {loops,upstream}=analysis
 const color=id=>loops.has(id)?'#ff6845':upstream.has(id)?'#ffbd65':'#98e5ce'
 const coords=[[338,214],[382,123],[416,199],[468,237],[502,156],[428,110]]
 let svg=`<defs>
 <linearGradient id="metal" x2=".4" y2="1"><stop stop-color="#899aa5"/><stop offset="1" stop-color="#3b4a56"/></linearGradient>
 <pattern id="floor" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 20L40 0 80 20 40 40Z" fill="none" stroke="#33434d" opacity=".6"/></pattern>
 <g id="wheel"><ellipse rx="28" ry="36" fill="#0a1016" stroke="#708391" stroke-width="3"/><ellipse rx="17" ry="23" fill="#263744" stroke="#78909f"/><ellipse rx="7" ry="10" fill="#92a3ab"/></g>
 </defs>
 <path d="M120 230 L430 66 730 210 430 378Z" fill="url(#floor)"/>
 <ellipse cx="424" cy="272" rx="177" ry="37" fill="#04080d" opacity=".6"/>
 <path d="M280 200 L440 118 579 185 579 233 409 323 280 255Z" fill="#202b35" stroke="#8c9eac"/>
 <path d="M409 322V263L579 182V235Z" fill="#354957"/>
 <use href="#wheel" x="321" y="265"/><use href="#wheel" x="380" y="294"/><use href="#wheel" x="541" y="251"/>
 <path d="M265 182 L437 96 591 170 415 265 265 191Z" fill="url(#metal)" stroke="#b3cad6" stroke-width="2"/>
 <path d="M285 180L437 106 569 170 414 251Z" fill="#152430" stroke="#516a7b"/>
 <path d="M297 179L435 112 557 170 414 240Z" fill="url(#floor)"/>
 <path d="M300 190L410 244M448 231L559 174" stroke="#c4d4d9" stroke-width="3"/>
 <path d="M278 210L307 224M360 252L394 270" stroke="${color('101-1')}" stroke-width="6"/>
 <path d="M442 273L552 217" stroke="#8399a6" stroke-width="3" stroke-dasharray="6 4"/>
 <g transform="translate(428 102)"><path d="M-34 0V36Q0 60 34 36V0" fill="#283743" stroke="#8ba1af"/><ellipse rx="34" ry="16" fill="#475d6a" stroke="#aec4cb"/><ellipse rx="21" ry="10" fill="#0e1e2b" stroke="${color('106-1')}"/><path d="M-33 15 Q0 36 33 15" fill="none" stroke="${color('106-1')}" stroke-width="4"/></g>
 <g transform="translate(428 102) scale(1 .4)"><circle r="100" fill="none" stroke="${color('106-1')}" opacity=".28"/><circle r="155" fill="none" stroke="${color('106-1')}" opacity=".18"/><path class="sweep" d="M0 0L-144 -55A155 155 0 0 1 -134 -78Z" fill="${color('106-1')}" opacity=".6"/></g>`
 const positions=[[32,174],[32,56],[32,292],[633,292],[633,174],[633,56]]
 for(const [i,r] of frame.rows.entries()){
  const [x,y]=positions[i],[u,v]=coords[i],c=color(r.id),left=x<100
  const status=omit===r.id?'WAIT REMOVED':loops.has(r.id)?'CYCLE':upstream.has(r.id)?'UPSTREAM':r.state
  svg+=`<g role="button" tabindex="0" aria-label="${r.name}" data-id="${r.id}"><path d="M${left?x+180:x} ${y+25} H${left?244:605} L${u} ${v}" fill="none" stroke="${c}" opacity=".72"/><circle cx="${u}" cy="${v}" r="9" fill="${c}" opacity=".24"/><circle cx="${u}" cy="${v}" r="4" fill="${c}"/><rect x="${x}" y="${y}" width="180" height="55" rx="8" stroke="${c}" stroke-width="${focus===r.id?2.5:1}" fill="#131d25"/><text class="name" x="${x+16}" y="${y+22}">${r.name.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text><text x="${x+16}" y="${y+43}" style="fill:${c}">${status}</text></g>`
 }
 return svg
}
