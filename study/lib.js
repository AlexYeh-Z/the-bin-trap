'use strict'
const fs = require('node:fs'), path = require('node:path')
const P=require('../src/pull')
const {spec}=P, bins=Object.keys(spec.bins)
const base=path.resolve(__dirname,'..')
const dir=process.env.BIN_DATA || path.join(base,'data')
const file=name=>path.join(dir,name)
const read=name=>JSON.parse(fs.readFileSync(file(name),'utf8'))
const put=(name,text)=>{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file(name),text)}
const write=(name,obj)=>put(name,JSON.stringify(obj,null,2)+'\n')
const round=(x,d=6)=>Number(x.toFixed(d))
function csv(name,rows,header=Object.keys(rows[0])) {
  function cell(x) {
    if(x===null) return ''
    if(typeof x==='number' && !Number.isFinite(x)) throw Error('Nonfinite number in '+name)
    if(typeof x==='number') return String(round(x,9))
    if(typeof x!=='string'||/[,\n"\r]/.test(x)) throw Error('Invalid field '+x+' in '+name)
    return x
  }
  put(name,[header.join(','),...rows.map(r=>header.map(k=>cell(r[k])).join(','))].join('\n')+'\n')
}
function rng(seed) {
  let state=seed>>>0
  return ()=>{
    state^=state<<13; state^=state>>>17; state^=state<<5
    return (state>>>0)/4294967296
  }
}
function sample(set,bin) {
  const [n,seed]=spec.samples[set], random=rng(seed+bins.indexOf(bin)*1000003)
  const rows=Array.from({length:n},(_,i)=>({bin,id:i+1}))
  for(const [key,[lo,hi]] of Object.entries({...spec.common,...spec.bins[bin].ranges})) {
    const z=rows.map((_,i)=>(i+random())/n)
    for(let i=n-1;i>0;i--){const j=Math.floor((i+1)*random()); [z[i],z[j]]=[z[j],z[i]]}
    const change=set==='stress'?spec.challenge[key]:undefined
    rows.forEach((r,i)=>{
      const value=lo+(hi-lo)*z[i]
      r[key]=round(key==='extra'?value+(change??0):value*(change??1),9)
    })
  }
  return rows
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const quant=(a,p=.5)=>{
  if(!a.length)return null
  const b=a.slice().sort((v,w)=>v-w), i=(b.length-1)*p, j=Math.floor(i)
  return b[j]+(b[Math.min(j+1,b.length-1)]-b[j])*(i-j)
}
const metrics=(r,b)=>[r.peak/(r.peak+b.peak),r.moved,r.line/(r.line+b.line)]
const loss=(v,w=spec.choice.weights)=>v.reduce((x,y,i)=>x+y*w[i],0)/w.reduce((x,y)=>x+y)
const head=['peak','excess','reaction','threshold','moved','cross','crossTime','line','grip','at','work','pressurePeak','airPeak','peakAir','peakDrag','peakRim','area','equivalentArea','seconds']
const compact=r=>Object.fromEntries(head.map(k=>[k,r[k]]))
function arms(ch) {
  const {direct,flat}=P
  const a=ch.action,d=ch.duct
  return {direct:[direct,flat],action:[a,flat],duct:[direct,d],both:[a,d],blocked:[direct,{...d,blocked:true}]}
}
module.exports={P,spec,bins,base,file,read,write,csv,rng,round,sample,mean,quant,metrics,loss,compact,arms}
