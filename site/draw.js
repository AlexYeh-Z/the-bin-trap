// Draw the same two sections and traces in a browser or a portable movie.
function plotter(P) {
  'use strict'
  const col={paper:'#fcfbf6',ink:'#123344',muted:'#405e69',blue:'#0c658d',teal:'#08705d',
    old:'#974600',rule:'#b9c9c5',air:'#d7edf5',cloth:'#abc8c0'}
  const txt=(c,t,x,y,size,ink=col.ink,align='left',weight=500)=>{
    c.fillStyle=ink;c.font=weight+' '+size+'px Arial, "PingFang SC", sans-serif'
    c.textAlign=align;c.textBaseline='alphabetic';c.fillText(t,x,y)
  }
  function path(c,points,width,color,fill,dash=[]) {
    c.beginPath();c.moveTo(...points[0])
    for(const pt of points.slice(1)){
      if(pt.length===2)c.lineTo(...pt)
      if(pt.length===4)c.quadraticCurveTo(...pt)
      if(pt.length===6)c.bezierCurveTo(...pt)
    }
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(width){c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
  }
  function box(c,x,y,w,h,r,fill,line=0,ink=col.ink){
    c.beginPath();c.roundRect(x,y,w,h,r)
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=line;c.strokeStyle=ink;c.stroke()}
  }
  function arrow(c,x,y,toX,toY,ink,w=2,head=5) {
    const a=Math.atan2(toY-y,toX-x)
    path(c,[[x,y],[toX,toY]],w,ink)
    for(const k of [-1,1])path(c,[[toX,toY],[toX-head*Math.cos(a+k*.62),toY-head*Math.sin(a+k*.62)]],w,ink)
  }
  function point(run,x) {
    const a=run.trace
    let low=0,high=a.length-1
    while(high-low>1){const j=(low+high)>>1;if(a[j].x<x)low=j;else high=j}
    return Math.abs(a[low].x-x)<Math.abs(a[high].x-x)?a[low]:a[high]
  }
  function section(c,bin,r,d,x,cx,top,W,H,ink) {
    const s=point(r,x),cfg=P.spec.bins[bin],u=x/cfg.stroke,rect=bin==='kitchen'
    const unit=Math.min(W/272,H/260)
    c.save();c.translate(cx,top+(H-260*unit)/2);c.scale(unit,unit)
    c.lineJoin='round';c.lineCap='round'
    const base=237,b=rect?81:87,w=rect?61:79,taper=rect?4:13
    const advance=u*(base-b)*cfg.stroke/cfg.height
    const y=base-11-advance,neck=72-advance,cut=neck+63, bottom=w-taper-10, side=w-11
    const moved=r.cross!==null && x>=r.cross
    const strip=d.count>0, wide=strip||s.gap>6
    const opening=wide?11:1
    // A small plan at the rim distinguishes the bore and channel positions.
    if(unit>.73){
      const planX=114,planY=28
      if(rect)box(c,planX-18,planY-13,36,26,4,'#e3eee9',1.7,col.muted)
      else { c.beginPath();c.arc(planX,planY,16,0,2*Math.PI);c.fillStyle='#e3eee9';c.fill();c.lineWidth=1.7;c.strokeStyle=col.muted;c.stroke() }
      const iw=rect?12:10
      for(const dir of [-1,1]){
        path(c,[[planX+dir*iw,planY-5],[planX,planY],[planX+dir*iw,planY+5]],1.4,ink)
      }
      box(c,planX-3,planY-4,6,8,2,ink)
      for(let j=0;j<d.count;j++)box(c,planX+(j?-1:1)*(rect?15:13)-3,planY-5,6,10,2,d.blocked?col.old:col.blue)
    }
    // Floor, shell in section, then the moving film and the soft load.
    path(c,[[-w-35,base+1],[w+35,base+1]],2,col.muted)
    for(let i=-w-27;i<w+32;i+=12)path(c,[[i,base+4],[i-5,base+9]],1.3,col.rule)
    const shell=[[-w,b],[-w+taper,base-9],[-w+taper,base,-w+taper+9,base],
      [w-taper-9,base],[w-taper,base,w-taper,base-9],[w,b]]
    path(c,shell,2.4,col.ink,'#bacfca')
    path(c,[[-w+7,b+1],[-w+taper+7,base-12],[-w+taper+8,base-7,-w+taper+13,base-7],
      [w-taper-13,base-7],[w-taper-8,base-7,w-taper-7,base-12],[w-7,b+1]],1.6,col.muted,col.air)
    path(c,[[-w+1,b],[w-1,b]],2,'#759792')
    for(const dir of [-1,1])box(c,dir*(w-1)-7,b-4,14,9,3,'#c7dbd6',2)
    for(const dir of [-1,1]){
      if(!(dir===1&&wide)&&!(dir===-1&&strip&&d.count===2))continue
      c.save();c.scale(dir,1)
      if(strip) {
        path(c,[[w-7,b-5],[w-7-taper,base-13],[w-17-taper,base-13],[w-17,b-5]],1.6,col.muted,'#edf8fa')
        path(c,[[w-17,b-5],[w-17-taper,base-13]],3,col.ink)
        if(d.blocked) path(c,[[w-7-taper,base-17],[w-17-taper,base-17]],6,col.old)
      }
      if(s.flow>.005&&(!strip||(!d.blocked&&r.equivalentArea>0))) {
        const z=strip?base-22:y-4
        path(c,[[w+25,b-22],[w-9,b-27,w-12,b+8],[w-12-taper,z]],2,col.blue,null,[5,5])
        arrow(c,w+18,b-23,w+6,b-22,col.blue,2.8,7)
        const phase=(s.t*.93)%1
        for(let j=0;j<3;j++){
          const v=(j+phase)/3
          const ay=b+11+v*(z-b-26)
          const ax=w-12-taper*(ay-b)/(base-b)
          arrow(c,ax,ay,ax-1,ay+11,col.blue,2.3,6)
        }
      }
      c.restore()
    }
    const left=-side+(d.count===2?opening:0),right=side-opening
    const l=-bottom+(d.count===2?opening:0),h=bottom-opening
    const tight=r.grip<80,half=tight?8:24
    const shade=ink===col.teal?'#def0e9':'#f4e5cb'
    const cloth=ink===col.teal?'#78b9a6':'#dcb073'
    const outline=[[-half,neck],[-half-11,neck+26,left-2,neck+23,left,cut],
      [l,y-12],[l,y,l+13,y],[h-16,y],[h,y,h,y-11],[right,cut-2],
      [right+1,neck+27,half+10,neck+25,half,neck]]
    path(c,outline,2.6,ink,shade)
    // Folded cloth in a transparent bag. Decorative folds are not fluid cells.
    for(let i=0;i<3;i++){
      const z=y-25-i*20, margin=i*3+4
      const L=l+margin,R=h-margin
      box(c,L,z,R-L,20,8,i===1?'#fffaf0':cloth,1.6,ink)
      if(i===1)path(c,[[L+16,z+6],[L+10,z+5,L+10,z+14,L+17,z+14],[R-14,z+14]],1.4,ink)
      else path(c,[[R-15,z+6],[R-9,z+5,R-9,z+13,R-17,z+13],[L+15,z+13]],1.4,ink)
    }
    for(const dir of [-1,1]){
      const x1=dir*half
      path(c,[[x1*.75,neck+3],[x1,neck+21,x1*1.6,neck+25]],1.7,ink)
      path(c,[[x1*.36,neck+3],[x1*.6,neck+24,x1,neck+40]],1.2,ink)
    }
    // The grip width here is schematic. The force plot and numeric rows carry scale.
    box(c,-half-3,neck-3,half*2+6,8,3,ink)
    for(const frac of [-.68,0,.68])arrow(c,frac*half,neck-6,frac*half,neck-19,ink,2.1,5.5)
    if(advance>10&&s.flow>.005) {
      const mid=(y+base-7)/2
      for(const side of [-1,1]){
        const sideX=side*(bottom-5)
        arrow(c,sideX,mid,sideX*.45,mid,col.blue,2.6,6)
      }
    }
    // Force passed into the shell, capped only for the graphic.
    const scale=Math.min(1.45,s.R/r.threshold)
    const X=-w-24
    path(c,[[X-10,base-58],[X+12,base-58]],2,col.muted,null,[3,3])
    arrow(c,X,base-4,X,base-4-Math.max(8,54*scale),ink,4,8)
    if(moved) {
      path(c,[[-w,base-1],[w,base-1]],3.6,ink,null,[6,5])
      for(const dir of [-1,1])arrow(c,dir*(w-2),base-7,dir*(w-2),base-28,ink,2.5,6)
    }
    c.restore()
  }
  function plot(c,runs,x,key,bounds,cn=false,movie=false) {
    const {X,Y,W,H}=bounds
    const end=runs[0].trace.at(-1).x,px=v=>X+left+(W-left-12)*v/end
    const size=movie?18:W<420?12:13, left=key==='line'?size*3.2:size*2.4
    const threshold=runs[0].threshold
    const max=Math.max(key==='R'?threshold:0,...runs.map(r=>r[key==='R'?'reaction':key==='force'?'peak':'line']))
    const unit=10**Math.floor(Math.log10(max*.56))
    const span=Math.ceil(max*.54/unit*2)*unit
    const bottom=Y+H-size-6, py=v=>bottom-v/span*(H-2*size-9)
    c.save();c.lineJoin='round'
    const lab=v=>key==='line'?v.toFixed(2):String(+v.toFixed(2))
    for(const j of [0,.5,1]){
      const y=py(span*j)
      path(c,[[px(0),y],[px(end),y]],1.1,col.rule)
      txt(c,lab(span*j),px(0)-6,y+size*.32,size,col.muted,'right')
    }
    const ticks=W<380?3:5
    for(let j=0;j<=ticks;j++){
      const z=Math.round(end*j/ticks)
      txt(c,j===ticks?z+' mm':String(z),px(z),bottom+size+4,size,col.muted,
        j===0?'left':j===ticks?'right':'center')
    }
    if(key==='R')path(c,[[px(0),py(threshold)],[px(end),py(threshold)]],movie?2.5:1.7,col.ink,null,[2.5,4])
    runs.forEach((r,j)=>{
      const ink=j?col.teal:col.old
      path(c,r.trace.map(p=>[px(p.x),py(p[key])]),movie?4.3:2.6,ink,null,j?[]:[9,5])
    })
    path(c,[[px(x),py(span)],[px(x),py(0)]],movie?2:1.4,col.muted)
    runs.forEach((r,j)=>{
      const p=point(r,x)
      c.beginPath();c.arc(px(p.x),py(p[key]),movie?6.3:4.6,0,2*Math.PI)
      c.fillStyle=j?col.teal:col.old;c.fill();c.strokeStyle=col.paper;c.lineWidth=1.4;c.stroke()
    })
    c.restore()
    return {left,right:12}
  }
  return {col,txt,box,arrow,path,point,section,plot}
}
if(typeof module==='object'&&module.exports)module.exports=plotter
