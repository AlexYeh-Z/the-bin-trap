'use strict'
const fs=require('node:fs'),pathUtil=require('node:path')
const {P,bins,spec,base,read,file,arms}=require('../study/lib')
const folder=pathUtil.join(process.env.BIN_OUT||base,'figures')
fs.mkdirSync(folder,{recursive:true})
function table(name){
  const [head,...body]=fs.readFileSync(file(name+'.csv'),'utf8').trim().split('\n')
  return body.map(row=>{const values=row.split(',')
    return Object.fromEntries(head.split(',').map((k,i)=>[k,values[i]!==''&&isFinite(values[i])?+values[i]:values[i]]))})
}
const chosen=read('selected.json'),holdout=read('holdout.json')
const labels={round:'Small round',kitchen:'Kitchen rectangle'}
const ink='#113345',dim='#425f69',rule='#bacbc7',blue='#16769a',green='#08735f',amber='#a04b09',
  cream='#fcfbf6',aqua='#d4eef0',sand='#faebd3';
const W=1160, n=x=>+x.toFixed(3), fix=(x,m=1)=>x.toFixed(m), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(x,y,s,size=24,color=ink,bold=400,where='start')=>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${bold}" fill="${color}" text-anchor="${where}">${esc(s)}</text>`;
const box=(x,y,w,h,color,rx=0)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${color}"/>`;
const circ=(x,y,r,c)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${c}"/>`;
const path=(d,c,w=2,fill='none',dash='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const points=ps=>ps.map(([x,y])=>n(x)+','+n(y)).join(' L');
const line=(x,y,X,Y,c=rule,w=2,d='')=>path('M'+points([[x,y],[X,Y]]),c,w,'none',d);
const curve=(ps,c,w=4,d='')=>path('M'+points(ps),c,w,'none',d);
const polygon=(ps,c,edge=ink,w=2)=>path('M'+points(ps)+'Z',edge,w,c);
function arrow(x,y,X,Y,c=amber){
  const a=Math.atan2(Y-y,X-x);
  const side=u=>[X-13*Math.cos(a+u*.54),Y-13*Math.sin(a+u*.54)];
  return line(x,y,X,Y,c,3.4)+polygon([[X,Y],side(1),side(-1)],c,c,1);
}

const mid=(x,y,s,size=24,color=ink,bold=500)=>text(x,y,s,size,color,bold,'middle')
const end=(x,y,s,size=24,color=ink,bold=500)=>text(x,y,s,size,color,bold,'end')
const wrap=(x,y,body)=>`<g transform="translate(${n(x)} ${n(y)})">${body}</g>`
function page(id,h,title,caption,body,alt=''){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(caption+' '+alt)}</desc>
<rect width="100%" height="100%" fill="${cream}"/>
<g font-family="Arial, Helvetica, sans-serif">
${text(32,51,title,36,ink,700)}
${line(32,75,W-32,75,ink,2.4)}
${body}
${line(32,h-60,W-32,h-60)}
${text(32,h-22,caption,22,dim)}
</g></svg>\n`
  if(/NaN|undefined|Infinity/.test(svg))throw Error('Invalid drawing')
  fs.writeFileSync(pathUtil.join(folder,id+'.svg'),svg)
}
function guide(){
  const stages=[
    ['Release the cuff','Free the whole rim.','Check the corners.'],
    ['Let air in','Draw slack inward.','Keep hands outside.'],
    ['Gather and lift','Spread the pull.','Stop if the bin moves.']]
  let s=''
  stages.forEach(([cap,t1,t2],i)=>{
    const raised=i===2,wide=i!==0,dy=raised?22:0
    let a=mid(0,0,cap,29,ink,700)
    a+=line(-129,251,129,251,dim,3)
    a+=path('M-100 92 L-86 244 Q-85 251 -79 251 H79 Q85 251 86 244 L100 92',ink,3.3,'#bad2ce')
    a+=path('M-89 92 L-76 241 H76 L89 92',dim,2,wide?aqua:cream)+line(-100,92,100,92,dim)
    for(const j of [-1,1])a+=box(j*95-12,85,24,11,ink,4)
    const b=wide?60:74,h=wide?63:86
    let bag=path(raised?'M-39 77 Q-85 102 -83 143 L-72 227 Q-72 236 -59 236 H50 Q61 236 61 223 L64 136 Q64 110 39 77Z':
      `M-89 58 L-76 225 Q-75 236 -62 236 H${b-13} Q${b} 236 ${b} 223 L${h} 118 L${wide?39:88} 58`,
      green,4,'#e1eee3')
    for(let j=0;j<3;j++){
      const y=199-j*30
      bag+=box(-66+j*4,y,118-j*5,27,j===1?'#9dcaba':'#6ca792',9)
      bag+=line(-54+j*4,y+14,39-j*2,y+14,green,2.4)
    }
    if(raised){
      bag+=box(-41,73,82,8,green,3)
      for(const j of [-1,0,1])bag+=arrow(j*28,66,j*28,38,green)
    }
    a+=wrap(0,-dy,bag)
    if(wide) {
      a+=path('M134 62 Q74 54 76 103 L69 218',blue,3.7,'none','7 7')
      a+=arrow(74,121,72,158,blue)
      if(raised)a+=arrow(62,222,19,222,blue)
      else a+=arrow(86,46,47,46,green)
    }else{
      a+=arrow(-103,78,-103,32,green)+arrow(102,78,102,32,green)
    }
    a+=mid(0,296,t1,24,dim)+mid(0,328,t2,24,dim)
    s+=wrap(210+i*370,126,a)
  })
  page('mechanism',547,'A slower start with a broad grip','Clean, light test loads only. Blue arrows show a possible path for air beneath the liner.',s,
    'Release all edges. Pull a slack fold inward at the top, gather the film broadly and lift gently.')
}


function forces(){
  let s=''
  for(const [j,bin] of bins.entries()){
    const a=P.midpoint(bin),r=P.run(a,P.direct,P.flat,{trace:true})
    const L=spec.bins[bin].stroke,M=bin==='round'?12:26
    const X=x=>x*445/L,Y=v=>280-v*238/M
    let g=text(0,2,labels[bin],27,ink,700)
    for(const q of [0,.5,1])g+=line(0,Y(M*q),445,Y(M*q))+end(-9,Y(M*q)+7,M*q,22)
    const pts=k=>r.trace.filter((_,i)=>i%4===0).map(p=>[X(p.x),Y(p[k])])
    g+=polygon([...pts('drag'),[445,280],[0,280]],'#ecd7b5','none',0)
    g+=polygon([...pts('R'),...pts('drag').reverse()],aqua,'none',0)
    g+=line(0,Y(r.threshold),445,Y(r.threshold),ink,3,'4 6')
    g+=curve(pts('force'),green,4.5)+curve(pts('R'),blue,4.5)+curve(pts('drag'),amber,3.8)
    g+=circ(X(r.cross),Y(r.threshold),6,ink)
    g+=text(0,315,'0 mm',22,dim)+mid(222,315,'Travel',22,dim)+end(445,315,L+' mm',22,dim)
    g+=text(0,362,'First lift at '+fix(r.cross)+' mm',24,ink,600)
    s+=wrap(88+j*566,184,g)
  }
  for(const [x,t,c,dash] of [[38,'Hand',green,''],[245,'Bin',blue,''],[433,'Contact',amber,''],[693,'Bin weight',ink,'4 6']])
    s+=line(x,117,x+51,117,c,4,dash)+text(x+63,125,t,24,c,600)
  s+=end(1125,125,'Force in N',23,dim)
  page('forces',636,'What reaches the bin?','Midpoint inputs, direct pull. Blue shading adds air resistance to contact. The hand also carries the load.',s)
}
function outcomes(){
  let s=''
  const cols=[['peak','Hand peak · N',32],['crossings','Lift · cases',512],['line','Film peak · N/mm',.16]]
  const names=[['direct','Direct'],['action','Technique'],['duct','Channels'],['both','Both'],['blocked','Sealed']]
  for(const [j,bin] of bins.entries()) {
    const v=holdout[bin]
    const y=122+j*299
    s+=text(32,y,labels[bin],26,ink,700)
    for(const [k,[key,title,max]] of cols.entries()){
      const x=300+k*288
      s+=text(x,y,title,24,dim,600)
      for(const [i,[arm,tag]] of names.entries()){
        const value=key==='crossings'?v[arm][key]:v[arm][key].mean
        const yy=y+49+i*44
        const clr=arm==='direct'?amber:arm==='blocked'?dim:arm==='both'?blue:green
        if(!k)s+=text(34,yy,tag,24,clr,i===0?700:500)
        s+=box(x,yy-15,176,13,'#e7ebe4',2)+box(x,yy-15,176*value/max,13,clr,2)
        s+=end(x+255,yy,key==='crossings'?value:fix(value,key==='peak'?2:3),24,ink,600)
      }
    }
    if(j===0)s+=line(32,378,1128,378)
  }
  page('outcomes',742,'Three outcomes, 512 matched cases per bin','Model means and threshold counts. A sealed profile has the same surface as the open channel.',s)
}
function design(){
  let s=''
  for(let i=0;i<2;i++){
    const closed=!!i
    let a=mid(0,0,closed?'Sealed control':'Open path',28,ink,700)
    a+=box(-172,89,257,235,'#dfebe6',10)
    a+=box(39,84,57,245,colGrey(),6)+box(51,84,33,245,'#e3f3f7')
    a+=line(95,71,95,340,ink,6)+line(-173,340,95,340,ink,6)
    a+=path('M-174 90 H38 V256 Q38 279 15 279 H-174',green,3.3,'#b9dacc')
    a+=text(-151,171,'Bag',27,green,700)+text(-151,208,'Same face',23,dim)
    a+=arrow(-20,198,31,198,dim)
    a+=path('M136 49 Q68 49 68 82 V290',blue,4,'none','8 8')+arrow(68,108,68,151,blue)
    if(!closed){
      a+=arrow(68,239,68,309,blue)+arrow(27,312,-68,312,blue)
      a+=text(117,240,'Air',23,blue,700)
    }else{
      a+=box(49,289,37,15,amber,2)
      a+=line(101,298,129,298,amber,2)+text(138,306,'Plug',23,amber,700)
    }
    s+=wrap(268+i*604,131,a)
  }
  function colGrey(){return '#809d9f'}
  s+=line(580,100,580,494)
  s+=mid(580,532,'One channel in the round bin     /     Two on opposite kitchen walls',26,ink,600)
  page('design',623,'Change the air path, keep the contact surface','Schematic section. The internal plug stops through-flow. Both profiles keep the same outer envelope.',s)
}
function grip() {
  const a=table('holdout').filter(r=>r.bin==='kitchen'&&r.id===178)
  const ref=a.find(x=>x.arm==='direct'),b=a.find(x=>x.arm==='action')
  let s=''
  for(const [i,r] of [ref,b].entries()){
    const width=r.grip*1.53,clr=i?green:amber
    let v=mid(0,0,i?'Air, then gather':'Direct pull',28,clr,700)
    v+=box(-width/2,115,width,62,i?'#cde6db':sand,5)+box(-width/2,115,width,6,clr)
    const N=9
    for(let j=0;j<N;j++){
      const x=width*(j-4)/(N+1)
      v+=arrow(x,111,x,111-780*r.line,clr)
    }
    v+=mid(0,158,fix(r.grip,0)+' mm carrying load',23,ink,600)
    v+=mid(0,227,fix(r.peak,2)+' N',34,ink,700)
    v+=mid(0,279,fix(r.line,4)+' N/mm',29,clr,700)
    s+=wrap(292+576*i,128,v)
  }
  const ratio=r=>fix((r-1)*100)
  s+=line(580,103,580,426)
  s+=mid(580,479,'Pull   '+ratio(b.peak/ref.peak)+'%       /       Sharing width   '+ratio(b.grip/ref.grip)+'%       /       Film load   +'+ratio(b.line/ref.line)+'%',26,ink,600)
  page('film',571,'A lighter pull can load the film more','Kitchen case 178. Both stay below lift-off. Arrows show force per width. No tear threshold is assumed.',s)
}

function map(){
  const cells=table('map')
  let s=''
  const colors=['#dfece4','#8dcbcd','#e3bb80','#ad512a']
  for(let i=0;i<4;i++){
    const x=[41,283,580,881][i]
    s+=box(x,105,26,24,colors[i])+text(x+37,125,['Neither','Direct only','Channels only','Both'][i],23,ink,600)
  }
  bins.forEach((bin,i)=>{
    const a=spec.bins[bin].ranges
    let g=mid(216,5,labels[bin],26,ink,700)
    for(const pt of cells.filter(r=>r.bin===bin)){
      const index=pt.direct+pt.duct*2
      g+=box(pt.ix*12,34+(24-pt.iy)*11,12.2,11.2,colors[index])
    }
    g+=line(0,34,0,309,ink)+line(0,309,444,309,ink)
    for(const t of [0,1]){
      g+=end(-10,42+268*t,fix(a.drag[1-t],2),21)
      g+=mid(t*432+6,341,a.leak[t],22)
    }
    g+=mid(220,341,'Air path (mm²)',22,dim)
    g+=text(-63,185,'N',23,dim,600)
    s+=wrap(100+i*560,191,g)
  })
  page('map',634,'Which pull reaches the lift threshold?','Wall drag increases upward. Existing air access increases to the right. All other inputs at midpoints.',s,
    'Compare the direct pull against the channel-only intervention at the same speed.')
}
function field(){
  let s=''
  const labels=[['Log every start','12 attempts','2 stopped'],['Inspect every bag','Lift, slip, marks','Holes and tears'],['Estimate effort','4 complete pairs','Both pulls measured']]
  for(const [i,[cap,line1,line2]] of labels.entries()){
    let a=mid(0,0,cap,28,ink,700)
    for(let y=0;y<2;y++)for(let x=0;x<6;x++){
      const stop=(y===0&&x===1)||(y===1&&x===3),off=i===2&&(x===1||x===3)
      const cx=-118+47*x,cy=77+51*y
      a+=circ(cx,cy,16,off?'#e9e7dc':stop?amber:i===1?blue:green)
      if(stop||off)a+=line(cx-7,cy,cx+7,cy,off?dim:cream,3)
      else a+=mid(cx,cy+6,y?'B':'A',16,'white',600)
    }
    a+=mid(0,194,line1,26,ink,600)+mid(0,230,line2,23,dim)
    s+=wrap(202+378*i,127,a)
  }
  page('field',451,'What stays in the analysis?','Synthetic log. A stopped trial still counts as an event. Its pair contributes no complete peak difference.',s)
}
function sensitivity(){
  const runs=table('flow')
  const names=['Rigid pocket','Flexible film','Leak exponent 0.65','Gap closes with time']
  const modes=['rigid','flex','exponent','timed']
  let s=''
  bins.forEach((bin,j)=>{
    const x=330+j*424
    s+=text(x,126,labels[bin],27,ink,700)
    const vals=(arm,variant)=>runs.find(z=>z.bin===bin&&z.arm===arm&&z.variant===variant).crossings
    modes.forEach((k,q)=>{
      const y=190+q*65
      if(!j)s+=text(31,y,names[q],24,dim)
      const a=vals('direct',k),b=vals('action',k)
      const X=v=>x+10+v*.94
      s+=line(X(b),y-8,X(a),y-8,rule,5)+circ(X(b),y-8,8,green)+circ(X(a),y-8,8,amber)
      s+=end(X(b)-15,y,b,23,green,600)+text(X(a)+15,y,a,23,amber,600)
    })
  })
  s+=circ(357,450,8,green)+text(376,458,'Technique',24,green,600)
  s+=circ(762,450,8,amber)+text(781,458,'Direct',24,amber,600)
  page('sensitivity',552,'How assumptions change the count','Cases reaching the threshold, out of 512. The round technique opens no extra gap, so timing has no effect.',s)
}
guide();forces();outcomes();design();grip();map();field();sensitivity()
