'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test')
const {P,spec,bins,file,read,sample,arms,compact}=require('../study/lib')
function readTable(name){
  const [header,...body]=fs.readFileSync(file(name+'.csv'),'utf8').trim().split('\n')
  const head=header.split(',')
  return body.map(line=>{
    const values=line.split(',')
    assert.equal(values.length,head.length)
    return Object.fromEntries(head.map((k,i)=>[k,values[i]===''?null:isNaN(+values[i])?values[i]:+values[i]]))
  })
}
const chosen=read('selected.json')
test('One input per stratum in each undisrupted sample and a distinct test split',()=>{
  for(const name of ['screen','holdout','stress']){
    const rows=readTable(name+'-inputs'),n=spec.samples[name][0]
    assert.equal(rows.length,n*2)
    for(const bin of bins){
      const cases=sample(name,bin)
      assert.deepEqual(rows.filter(r=>r.bin===bin),cases)
      if(name==='stress')continue
      for(const [key,[lo,hi]] of Object.entries({...spec.common,...spec.bins[bin].ranges})){
        const levels=cases.map(s=>Math.floor(n*(s[key]-lo)/(hi-lo)))
        assert.equal(new Set(levels).size,n,key)
        assert.ok(Math.min(...levels)===0&&Math.max(...levels)===n-1)
      }
    }
  }
  assert.equal(new Set(Object.values(spec.samples).map(a=>a[1])).size,3)
})
test('Candidate grid size, independent eligibility and screen winners',()=>{
  const table=readTable('candidates'),stability=readTable('stability')
  for(const bin of bins)for(const kind of ['action','duct']){
    const all=table.filter(r=>r.bin===bin&&r.kind===kind),ok=all.filter(r=>r.ok)
    assert.equal(all.length,kind==='action'?12:85)
    const winners=ok.filter(r=>r.pick)
    assert.equal(winners.length,1)
    assert.equal(winners[0].loss,Math.min(...ok.map(x=>x.loss)))
    const c=chosen[bin]
    assert.equal(winners[0].code,kind==='action'?c.action.method+'-'+c.action.speed:
      [c.duct.count,c.duct.width,c.duct.depth].join('x'))
    assert.equal(stability.filter(r=>r.bin===bin&&r.kind===kind).reduce((u,v)=>u+v.wins,0),500)
  }
})
for(const set of ['holdout','stress']){
  test(set+' reproduces every reported row, sign and exception',()=>{
    const table=readTable(set),totals=read(set+'.json'),except=readTable(set+'-exceptions')
    const n=spec.samples[set][0]
    assert.equal(table.length,n*10)
    const ids=new Set(except.map(r=>[r.bin,r.id,r.arm].join('/')))
    assert.equal(ids.size,except.length)
    for(const bin of bins){
      const cases=sample(set,bin)
      const reference=cases.map(s=>P.run(s))
      for(const [arm,args] of Object.entries(arms(chosen[bin]))){
        const rows=table.filter(r=>r.arm===arm&&r.bin===bin)
        assert.equal(rows.length,n)
        for(const [i,row] of rows.entries()){
          const a=P.run(cases[i],...args),b=reference[i]
          assert.equal(row.id,i+1)
          for(const [k,v] of Object.entries(compact(a))){
            if(v===null)assert.equal(row[k],null)
            else assert.ok(row[k]!==null&&Math.abs(row[k]-v)<1e-7,k)
          }
          assert.equal(ids.delete([bin,i+1,arm].join('/')),arm!=='direct'&&
            !!(a.peak>b.peak+1e-8||a.line>b.line+1e-8||a.moved))
        }
        const t=totals[bin][arm]
        assert.equal(t.crossings,rows.filter(r=>r.moved).length)
        assert.ok(Math.abs(t.peak.mean-rows.reduce((v,r)=>v+r.peak,0)/n)<.000001)
      }
    }
    assert.equal(ids.size,0)
  })
}
test('Reversal, blocked control, convergence and time-budget statements',()=>{
  const t=readTable('tolerance').filter(r=>r.bin==='kitchen'&&r.arm==='action'&&r.ref==='direct')
  assert.deepEqual(t.map(r=>r.mixed),[45,2,0,0])
  for(const bin of bins){
    const r=read('resolution.json')[bin]
    assert.equal(r.flips,0);assert.ok(r.maxPeakN<.01)
    assert.equal(readTable('time-budget').find(r=>r.budget===4&&r.bin===bin).code,'regather-50')
    const c=readTable('controls').find(r=>r.name==='open-minus-blocked'&&r.bin===bin)
    assert.equal(c.noWorse,512);assert.equal(c.worsePeak,0)
  }
  const a=readTable('holdout').filter(r=>r.bin==='kitchen'&&r.id===178)
  assert.ok(a[0].peak>a[1].peak+.2 && a[1].line>a[0].line*1.05)
})
test('The independent solver table agrees on every reference summary',()=>{
  const data=read('holdout.json'),f=readTable('flow')
  assert.equal(f.length,40)
  for(const row of f.filter(r=>r.variant==='rigid')){
    const expected=data[row.bin][row.arm]
    assert.equal(row.avgN,expected.peak.mean)
    assert.equal(row.crossings,expected.crossings)
    assert.equal(row.avgLine,expected.line.mean)
  }
})
