'use strict'
const {P,spec,bins,write,csv,sample,mean,quant,round,arms,loss,metrics}=require('./lib')
const {grid}=require('./select')
// Steady make-up flow at the instant of maximum speed versus a transient stroke.
function testLimit(s,a,d) {
  const bin=spec.bins[s.bin],A=P.area(s.bin)*s.fraction,x=bin.stroke/2
  const contact=s.drag*(1+s.extra*P.envelope(d).box/bin.stripBudget)
  const drag=contact*(1-.5*s.fade)*(1+(s.startup-1)*Math.exp(-x/6))
  const budget=Math.max(0,(s.shell*P.g-drag)/A)
  const duct=P.equivalent(s.bin,d,s.darcy,s.minor,s.open)
  const gap=a.method==='straight'?0:s.gap*s.wrinkle*Math.exp(-.5/s.life)
  const capacity=((s.leak+duct+gap)*Math.sqrt(2*budget/spec.constants.rho)+s.conduct*budget)*1e-6
  const critical=capacity*1e3/A
  const breakout=Number(contact*s.startup>=s.shell*P.g)
  return {breakout,budget,critical,estimate:Number(breakout||a.speed>=critical)}
}
function challenge(chosen) {
  const convergence={},rule=[],bias=[],friction=[],ranks=[],timing=[],tiles=[]
  for(const bin of bins) {
    const ch=chosen[bin], params=spec.bins[bin], scenarios=sample('holdout',bin)
    const refs=scenarios.map(s=>P.run(s))
    const checks=Object.entries(arms(ch))
    const all=[]
    for(const [arm,[a,d]] of checks) {
      for(const s of scenarios) {
        const r=P.run(s,a,d)
        const {estimate,breakout,budget,critical}=testLimit(s,a,d)
        rule.push({bin,id:s.id,arm,breakout,budget,critical,estimate,actual:r.moved})
        const fine=P.run(s,a,d,{steps:4*spec.constants.steps})
        all.push({peak:Math.abs(fine.peak-r.peak),line:Math.abs(fine.line-r.line),
          changed:Math.abs(fine.moved-r.moved),work:Math.abs(fine.work-r.work),
          residual:r.residual,pressure:r.pressurePeak})
      }
      const cases=rule.filter(r=>r.bin===bin&&r.arm===arm)
      bias.push({bin,arm,n:cases.length,breakout:cases.filter(r=>r.breakout).length,
        falsePositive:cases.filter(r=>r.estimate&&!r.actual).length,falseNegative:cases.filter(r=>!r.estimate&&r.actual).length,
        criticalMedian:quant(cases.map(r=>r.critical))})
    }
    const max=k=>Math.max(...all.map(r=>r[k]))
    convergence[bin]={n:all.length,maxPeakN:max('peak'),maxLine:max('line'),maxWorkJ:max('work'),
      maxMassBalancePaM3:max('residual'),maxPa:max('pressure'),flips:all.reduce((n,r)=>n+r.changed,0)}
    // Include the choices that the time budget excluded. Compare on fresh cases
    // as a sensitivity check only, never as a second fit.
    const rows=grid(bin,'action').map(o=>{
      const runs=scenarios.map(s=>P.run(s,o.action))
      const value=mean(runs.map((r,i)=>loss(metrics(r,refs[i]))))
      const v={bin,code:o.code,eligible:o.ok,seconds:o.seconds,loss:value,
        peak:mean(runs.map(r=>r.peak)),line:mean(runs.map(r=>r.line)),crossings:runs.filter(r=>r.moved).length}
      ranks.push(v)
      return v
    })
    for(const budget of [0,.6,1,1.5,1.8,2,2.55,2.8,3.6,4]) {
      const [best]=rows.filter(r=>r.seconds<=2*params.stroke/100+budget+1e-9).sort((a,b)=>a.loss-b.loss)
      timing.push({bin,budget,code:best.code,loss:best.loss,seconds:best.seconds})
    }
    // Draw a map of the actual reference reaction and where its peak occurs.
    for(let iy=0;iy<=24;iy++) for(let ix=0;ix<=36;ix++) {
      const mid=P.midpoint(bin)
      const leak=params.ranges.leak,drag=params.ranges.drag
      const s={...mid,leak:leak[0]+(leak[1]-leak[0])*ix/36,drag:drag[0]+(drag[1]-drag[0])*iy/24}
      const flags=Object.fromEntries(checks.map(([arm,[a,d]])=>[arm,P.run(s,a,d).moved]))
      tiles.push({bin,ix,iy,leak:s.leak,drag:s.drag,...flags})
    }
    for(const extra of [-.12,0,.12,.24,.36,.48]) {
      const runs=scenarios.map(s=>P.run({...s,extra},P.direct,ch.duct))
      friction.push({bin,extra,peak:mean(runs.map(r=>r.peak)),worse:runs.filter((r,i)=>r.peak>refs[i].peak+1e-8).length,
        crossings:runs.filter(r=>r.moved).length,newCrossings:runs.filter((r,i)=>r.moved&&!refs[i].moved).length})
    }
  }
  write('resolution.json',convergence);csv('rule.csv',rule);csv('rule-summary.csv',bias)
  csv('time-budget.csv',timing);csv('action-check.csv',ranks)
  csv('map.csv',tiles);csv('contact.csv',friction)
}
module.exports={challenge,testLimit}
