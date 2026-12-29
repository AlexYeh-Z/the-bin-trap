'use strict'
// Dimension studies in mm. Each sealed specimen has a 2 mm internal plug.
// Create two rings of matching rays around a rounded solid and rectangular lumen.
const fs=require('node:fs'),path=require('node:path')
const {base,read,spec,bins}=require('../study/lib')
function radius(x,y,X,Y,R) {
  const a=Math.abs(x),b=Math.abs(y)
  if (!R || X*b <= (Y-R)*a || Y*a <= (X-R)*b) return Math.min(X/a,Y/b)
  const u=X-R,v=Y-R,t=a*u+b*v
  return t+Math.sqrt(t*t+R*R-u*u-v*v)
}
const bevel=.7,detail=5
function mesh(bin,blocked=false){
  const d=read('selected.json')[bin].duct,cfg=spec.bins[bin],sp=spec.ducts
  const H=cfg.height-sp.clearance,faces=[]
  const W=d.width/2,D=d.depth/2
  const angles=new Set()
  const add=a=>angles.add(Math.round(a*1e9)/1e9)
  for(let q=0;q<4;q++){
    const sx=q%2?-1:1,sy=q>1?-1:1
    const ray=(x,y)=>add((Math.atan2(y*sy,x*sx)+2*Math.PI)%(2*Math.PI))
    for(let k=0;k<=detail;k++){
      const off=bevel*(1-Math.sin(k*Math.PI/(2*detail)))
      ray(W+off,D+off)
    }
    for(let j=0;j<=10;j++) {
      const u=j*Math.PI/20
      ray(W+sp.wall-sp.corner+sp.corner*Math.cos(u),D+sp.wall-sp.corner+sp.corner*Math.sin(u))
    }
  }
  for(let i=0;i<48;i++)add(i*Math.PI/24)
  const rays=[...angles].sort((a,b)=>a-b).map(a=>[Math.cos(a),Math.sin(a)])
  function wall(A,B,flip=false) {
    for(let i=0;i<rays.length;i++) {
      const j=(i+1)%rays.length
      if(flip)faces.push([A[i],B[j],A[j]],[A[i],B[i],B[j]])
      else faces.push([A[i],A[j],B[j]],[A[i],B[j],B[i]])
    }
  }
  for(let n=0;n<d.count;n++){
    const offset=d.count===1?0:(n?1:-1)*(cfg.depth/2-D-sp.wall)
    function ring(z,out,off=0){
      const r=out?sp.corner-off:0,border=out?sp.wall-off:off
      return rays.map(([x,y])=>{
        const s=radius(x,y,W+border,D+border,r)
        return [x*s,y*s+offset,z]
      })
    }
    // The bases of the quarter-round rims share exact vertices with the walls.
    function rim(top){
      let outer,inner
      for(let j=0;j<=detail;j++){
        const t=j*Math.PI/(2*detail),z=bevel*(1-Math.cos(t)),off=bevel*(1-Math.sin(t))
        const a=ring(top?H-z:z,true,off),b=ring(top?H-z:z,false,off)
        if(j===0)wall(b,a,top)
        else { wall(outer,a,top);wall(inner,b,!top) }
        outer=a;inner=b
      }
      return {inner,outer}
    }
    const bottom=rim(false),top=rim(true)
    wall(bottom.outer,top.outer)
    if(!blocked) wall(bottom.inner,top.inner,true)
    else {
      const lower=ring(4,false),upper=ring(6,false)
      wall(bottom.inner,lower,true);wall(upper,top.inner,true)
      for(let i=0;i<rays.length;i++){
        const j=(i+1)%rays.length
        faces.push([[0,offset,4],lower[j],lower[i]],[[0,offset,6],upper[i],upper[j]])
      }
    }
  }
  return faces
}
function stl(name,faces){
  const bytes=Buffer.alloc(84+50*faces.length)
  bytes.write('The Bin Trap | '+name+' | mm | study geometry only',0,'ascii')
  bytes.writeUInt32LE(faces.length,80)
  let offset=84
  for(const face of faces){
    const [a,b,c]=face.map(pt=>pt.map(v=>Math.fround(Math.abs(v)<1e-7?0:v)))
    const [u,v,w]=b.map((t,i)=>t-a[i]), [x,y,z]=c.map((t,i)=>t-a[i])
    const normal=[v*z-w*y,w*x-u*z,u*y-v*x],mag=Math.hypot(...normal)
    if(!(mag>1e-8))throw Error('Degenerate triangle')
    for(const value of [...normal.map(t=>t/mag),...a,...b,...c]){bytes.writeFloatLE(value,offset);offset+=4}
    offset+=2
  }
  return bytes
}
if(require.main===module){
  const dir=path.join(process.env.BIN_OUT||base,'models')
  fs.mkdirSync(dir,{recursive:true})
  for(const bin of bins)for(const blocked of [false,true]){
    const name=bin+'-'+(blocked?'sealed':'open')
    fs.writeFileSync(path.join(dir,name+'.stl'),stl(name,mesh(bin,blocked)))
  }
}
module.exports={mesh,stl}
