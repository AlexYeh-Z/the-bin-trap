'use strict'
const {P,spec,bins,arms,csv,sample}=require('./lib')
// Descriptive post-screen checks. Thresholds express reporting choices only.
function limits(chosen) {
  const table=[],near=[],lines=[]
  for(const bin of bins){
    const pairs=sample('holdout',bin)
    const runs=Object.fromEntries(Object.entries(arms(chosen[bin])).map(([arm,args])=>[arm,pairs.map(s=>P.run(s,...args))]))
    for(const [arm,ref] of [['action','direct'],['duct','direct'],['both','direct'],['both','action'],['duct','blocked']]){
      for(const [tol,percent] of [[0,0],[.2,5],[.5,10],[1,15]]){
        const row={bin,arm,ref,tol,percent,lowerPull:0,higherPull:0,higherLine:0,mixed:0,bothClearMixed:0}
        for(const [i,r] of runs[arm].entries()){
          const b=runs[ref][i]
          const lower=r.peak<b.peak-tol-1e-8,higher=r.line>b.line*(1+.01*percent)+1e-8
          row.lowerPull+=Number(lower)
          row.higherPull+=Number(r.peak>b.peak+tol+1e-8)
          row.higherLine+=Number(higher)
          row.mixed+=Number(lower&&higher)
          row.bothClearMixed+=Number(lower&&higher&&!r.moved&&!b.moved)
        }
        table.push(row)
      }
    }
    for(const [arm,records] of Object.entries(runs)){
      const valid=records.filter(r=>Math.abs(r.reaction-r.threshold)>.1*r.threshold)
      near.push({bin,arm,n:records.length,below:valid.filter(r=>!r.moved).length,near:records.length-valid.length,
        above:valid.filter(r=>r.moved).length})
    }
    // Vary width independently of airflow, keeping every force unchanged.
    for(const q of [.25,.5,.65,.75,.85,.9,.95,1,1.05]){
      for(const arm of ['action','duct','both']){
        const high=runs[arm].filter((r,i)=>r.peak/(pairs[i].grip*q)>runs.direct[i].line+1e-8)
        lines.push({bin,arm,widthFraction:q,n:pairs.length,higherLine:high.length})
      }
    }
  }
  csv('tolerance.csv',table);csv('near-lift.csv',near);csv('width.csv',lines)
}
module.exports={limits}
