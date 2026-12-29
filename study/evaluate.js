'use strict'
const {P,spec,bins,write,csv,sample,mean,quant,metrics,loss,compact,arms,round}=require('./lib')
function summarize(runs,ref) {
  const n=runs.length
  const out={n}, keys=['peak','excess','line','moved','work','reaction','pressurePeak']
  const deltas=k=>runs.map((r,i)=>r[k]-ref[i][k])
  for(const k of keys) {
    const a=runs.map(r=>r[k]), d=deltas(k)
    out[k]={mean:round(mean(a)),median:round(quant(a)),meanChange:round(mean(d)),
      p10Change:round(quant(d,.1)),p90Change:round(quant(d,.9)),
      worse:d.filter(x=>x>1e-8).length,better:d.filter(x=>x < -1e-8).length}
  }
  const count=fn=>runs.filter((r,i)=>fn(r,ref[i])).length
  out.crossings=count(r=>r.moved)
  out.seconds=round(runs[0].seconds)
  out.loss=round(mean(runs.map((r,i)=>loss(metrics(r,ref[i])))))
  out.easierButHigherLine=count((r,b)=>r.peak < b.peak-1e-8 && r.line>b.line+1e-8)
  out.noWorse=count((r,b)=>r.peak<=b.peak+1e-8 && r.line<=b.line+1e-8 && r.moved<=b.moved)
  // Conditioning on completion changes the comparison. Keep these rows separate.
  const complete=deltas('peak').filter((_,i)=>!ref[i].moved&&!runs[i].moved)
  out.neitherCrossed=complete.length
  out.meanPeakChangeNeither=complete.length?round(mean(complete)):null
  return out
}
function evaluate(set,chosen) {
  const inputs=[],raw=[],exceptions=[],totals={}
  for(const bin of bins) {
    const cases=sample(set,bin), ch=chosen[bin]
    inputs.push(...cases)
    totals[bin]={}
    let ref
    for(const [arm,[a,d]] of Object.entries(arms(ch))) {
      const runs=cases.map(s=>P.run(s,a,d))
      if(arm==='direct')ref=runs
      totals[bin][arm]=summarize(runs,ref)
      runs.forEach((r,i)=>{
        const id=cases[i].id,b=ref[i]
        raw.push({bin,id,arm,...compact(r)})
        const deltaPeak=r.peak-b.peak,deltaLine=r.line-b.line,deltaMoved=r.moved-b.moved
        if(arm!=='direct'&&(deltaPeak>1e-8||deltaLine>1e-8||deltaMoved>0||r.moved)) {
          exceptions.push({bin,id,arm,deltaPeak,deltaLine,deltaMoved,stillCrosses:r.moved*b.moved})
        }
      })
    }
  }
  csv(set+'-inputs.csv',inputs); csv(set+'.csv',raw)
  csv(set+'-exceptions.csv',exceptions);write(set+'.json',totals)
  return totals
}
function evaluateControls(chosen) {
  const table=[],margins=[],interactions=[],sweeps=[]
  for(const bin of bins) {
    const ch=chosen[bin], cases=sample('holdout',bin)
    const {action:a,duct:d}=ch,{direct,flat}=P
    const ref=cases.map(s=>P.run(s))
    const run=(s,m=direct,h=flat,opt)=>P.run(s,m,h,opt)
    const check=(name,fn,vs=ref,label='direct')=>{
      const x=cases.map(fn),r=summarize(x,vs)
      table.push({bin,name,vs:label,n:x.length,seconds:r.seconds,meanPeak:r.peak.mean,changePeak:r.peak.meanChange,
        crossings:r.crossings,prevented:r.moved.better,added:r.moved.worse,meanLine:r.line.mean,
        changeLine:r.line.meanChange,worsePeak:r.peak.worse,worseLine:r.line.worse,
        easierButHigherLine:r.easierButHigherLine,noWorse:r.noWorse,meanWork:r.work.mean})
      return x
    }
    const act=check('chosen-action',s=>run(s,a))
    const duct=check('chosen-duct',s=>run(s,direct,d))
    const both=check('combined',s=>run(s,a,d))
    const blocked=check('blocked',s=>run(s,direct,{...d,blocked:true}))
    check('open-minus-blocked',(_,i)=>duct[i],blocked,'blocked')
    check('additional-duct',(_,i)=>both[i],act,'chosen-action')
    for(const method of ['straight','regather','pinch'])
      for(const speed of [50,65,80,100])check(method+'-'+speed,s=>run(s,{method,speed}))
    const slow={method:'regather',speed:65},narrow={method:'pinch',speed:65}
    const wide=cases.map(s=>run(s,slow))
    check('pinch-vs-regather',s=>run(s,narrow),wide,'regather-65')
    check('grip-only',s=>run({...s,regather:s.pinch},slow),wide,'regather-65')
    check('no-path',s=>run({...s,wrinkle:0},slow))
    check('no-air-resistance',s=>run(s,direct,flat,{noAir:true}))
    check('no-contact',s=>run(s,direct,flat,{noContact:true}))
    const jam=bin==='round'?6:14
    for(const [key,m,h] of [['direct',direct,flat],['both',a,d]]) {
      check(key+'-snag',s=>run(s,m,h,{catchN:jam}))
      check(key+'-early-tip',s=>run(s,m,h,{thresholdFactor:2/3}))
    }
    for(const open of [0,.05,.1,.2,.35,.5,.75,1]) {
      const vals=cases.map(s=>run({...s,open},direct,d))
      const m=summarize(vals,ref)
      sweeps.push({bin,open,meanPeak:m.peak.mean,meanChange:m.peak.meanChange,worse:m.peak.worse,
        crossings:m.crossings,extra:m.moved.worse,prevented:m.moved.better})
    }
    for(const k of ['peak','moved','line','work']) {
      const changes=ref.map((r,i)=>both[i][k]-act[i][k]-duct[i][k]+r[k])
      interactions.push({bin,metric:k,mean:mean(changes),p10:quant(changes,.1),p90:quant(changes,.9),
        negative:changes.filter(x=>x < -1e-8).length,positive:changes.filter(x=>x>1e-8).length})
    }
    cases.forEach((s,i)=>{
      const r=ref[i], crit=s.shell*P.g/r.area
      const needed=duct[i].peak/r.peak
      margins.push({bin,id:s.id,airOnlyPa:crit,contactOnly:s.drag*s.startup>=r.threshold?1:0,
        atRisk10pct:Number(Math.abs(r.reaction-r.threshold)<.1*r.threshold),
        gripFractionAction:act[i].peak/r.peak,gripFractionDuct:needed,gripFractionBoth:both[i].peak/r.peak})
    })
  }
  csv('controls.csv',table);csv('margins.csv',margins)
  csv('interactions.csv',interactions);csv('blockage.csv',sweeps)
}
module.exports={evaluate,evaluateControls,summarize}
