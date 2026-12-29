'use strict'
const {P,spec,bins,write,csv,rng,sample,mean,round,metrics,loss}=require('./lib')
function grid(bin,kind) {
  const rows=[], config=spec.bins[bin]
  function add(action,duct) {
    const setup = spec.actions.setup[action.method]
    const seconds=setup+2*config.stroke/action.speed
    const {face,box,thickness}=P.envelope(duct)
    const ok=seconds<=config.budget+2*config.stroke/100+1e-9 &&
      face<=config.maxFace && box<=config.stripBudget && thickness<=config.maxDepth
    const code=kind==='action'?action.method+'-'+action.speed:
      (duct.count?[duct.count,duct.width,duct.depth].join('x'):'flat')
    rows.push({code,action,duct,box,seconds,ok:Number(ok)})
  }
  if(kind==='action') {
    for(const method in spec.actions.setup) for(const speed of spec.actions.speed) add({method,speed},P.flat)
  } else {
    add(P.direct,P.flat)
    for(const count of spec.ducts.counts) for(const width of spec.ducts.width)
      for(const depth of spec.ducts.depth) add(P.direct,{count,width,depth})
  }
  return rows
}
function ranked(rows,weights,idx) {
  return rows.map(r=>{
    const values=idx ? idx.map(i=>r.costs[i]):r.costs
    const cost=mean(values.map(v=>loss(v,weights)))
    return {...r,cost}
  }).sort((a,b)=>a.cost-b.cost||a.seconds-b.seconds||a.box-b.box||(a.code<b.code?-1:a.code>b.code?1:0))
}
function select() {
  const chosen={},table=[],inputs=[],preferences=[],stability=[]
  for(const bin of bins) {
    const cases=sample('screen',bin)
    inputs.push(...cases)
    const refs=cases.map(x=>P.run(x))
    chosen[bin]={}
    for(const kind of ['action','duct']) {
      const all=grid(bin,kind)
      const eligible=all.filter(x=>x.ok)
      for(const row of eligible) {
        const runs=cases.map(s=>P.run(s,row.action,row.duct))
        row.costs=runs.map((r,i)=>metrics(r,refs[i]))
        row.peak=mean(runs.map(r=>r.peak));row.moved=runs.filter(r=>r.moved).length;row.line=mean(runs.map(r=>r.line))
      }
      const [winner]=ranked(eligible)
      const pick=winner[kind]
      chosen[bin][kind]=pick
      for(const r of all) {
        const {code,ok,box,seconds}=r
        table.push({bin,kind,code,ok,box,seconds,peak:r.peak??null,moved:r.moved??null,line:r.line??null,
          loss:ok?mean(r.costs.map(v=>loss(v))):null,pick:Number(winner.code===code)})
      }
      for(const w of [[1,1,1],[4,1,1],[1,4,1],[1,1,4],[1,0,0],[0,1,0],[0,0,1]]) {
        const sorted=ranked(eligible,w)
        preferences.push({bin,kind,weights:w.join('-'),winner:sorted[0].code,
          cost:sorted[0].cost,regret:sorted.find(r=>r.code===winner.code).cost-sorted[0].cost})
      }
      const wins={},random=rng(spec.choice.seed+bins.indexOf(bin))
      for(let j=0;j<spec.choice.repeats;j++) {
        const ids=cases.map(()=>Math.floor(random()*cases.length)), best=ranked(eligible,undefined,ids)[0].code
        wins[best]=(wins[best]||0)+1
      }
      for(const r of ranked(eligible)) stability.push({bin,kind,code:r.code,
        wins:wins[r.code]||0,margin:round(r.cost-winner.cost,9)})
    }
  }
  csv('screen-inputs.csv',inputs)
  csv('candidates.csv',table); csv('preferences.csv',preferences); csv('stability.csv',stability)
  write('selected.json',chosen)
  return chosen
}
module.exports={select,grid}
if(require.main===module) console.log(select())
