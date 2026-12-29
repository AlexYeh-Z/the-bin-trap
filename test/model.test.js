'use strict'
const assert=require('node:assert/strict'),test=require('node:test')
const {P,bins,read,sample,arms}=require('../study/lib')
const {testLimit}=require('../study/robust')
const close=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const selected=read('selected.json')
test('Geometry and the air-only lift calculation',()=>{
  close(P.area('round'),Math.PI*.11**2)
  close(P.area('kitchen'),.32*.235)
  const r=P.run(P.midpoint('round'))
  close(r.threshold/r.area,210.2,.1)
  assert.equal(P.envelope(selected.round.duct).box,408)
  assert.equal(P.envelope(selected.kitchen.duct).box,816)
})
test('Sealed gas conserves pressure times volume at every step',()=>{
  const V=.000135,p=P.spec.constants.ambientPa
  let d=0
  for(let j=0;j<100;j++){
    d=P.pressure(d,V*(1+j/100),V/100,.01,0,0)
    close((p-d)*(V*(1+(j+1)/100)),p*V,1e-10)
  }
  close(d,p/2)
  assert.equal(P.pressure(0,V,0,.001,0,0),0)
  assert.ok(P.pressure(d,2*V,0,.1,1e-4,0)<d)
})
test('Smooth travel, units, and characteristic time',()=>{
  for(const v of [50,65,100]){
    const mid=P.motion(.5,140,v),end=P.motion(1,140,v)
    close(mid.x,70);close(mid.v,v);close(mid.a,0)
    close(end.x,140);close(end.v,0);close(end.t*v,280)
    const a=P.motion(.25,140,v),b=P.motion(.250001,140,v)
    close((b.v-a.v)/1000/(b.t-a.t),a.a,1e-6)
  }
})
for(const bin of bins){
  const m=P.midpoint(bin),ch=selected[bin]
  test(bin+' balances air, film and shell forces',()=>{
    for(const [a,d] of Object.values(arms(ch))){
      const r=P.run(m,a,d,{trace:true})
      assert.ok(r.residual<1e-10)
      assert.equal(r.trace.length,1025)
      assert.equal(r.trace[0].deficit,0)
      assert.equal(r.cross,r.trace.find(s=>s.R>=r.threshold)?.x??null)
      close(Math.max(...r.trace.map(t=>t.line)),r.line)
      for(const t of r.trace){
        close(t.force,m.load*(P.g+t.a)+t.air+t.drag+t.rim)
        close(t.R,t.air+t.drag+t.rim)
        assert.ok(t.flow>=0&&t.deficit>=0&&t.deficit<P.spec.constants.ambientPa)
      }
    }
  })
  test(bin+' has a friction floor even with no pressure drop',()=>{
    const a=P.run(m,P.direct,P.flat,{noAir:true})
    close(a.reaction,m.startup*m.drag)
    const clear=P.run({...m,load:2},P.direct,P.flat,{noContact:true,noAir:true})
    close(clear.reaction,0);close(clear.work,0);assert.equal(clear.cross,null)
    const jam=P.run(m,P.direct,P.flat,{noAir:true,catchN:40})
    assert.equal(jam.moved,1)
    assert.equal(P.run({...m,drag:50}).cross,0)
  })
  test(bin+' varying the grip alone cannot change air or reaction',()=>{
    const a=P.run(m,ch.action,ch.duct),b=P.run({...m,grip:2*m.grip},ch.action,ch.duct)
    close(a.line,2*b.line);close(a.reaction,b.reaction);close(a.peak,b.peak)
    const c=P.run({...m,load:m.load*3},ch.action,ch.duct)
    close(c.reaction,a.reaction);assert.equal(c.moved,a.moved);assert.ok(c.peak>a.peak)
  })
  test(bin+' extra flow cannot raise deficit against matched surfaces',()=>{
    const d=ch.duct
    for(const s of sample('holdout',bin).slice(0,10)){
      const open=P.run(s,P.direct,d,{trace:true})
      const sealed=P.run(s,P.direct,{...d,blocked:true},{trace:true})
      for(const [i,p] of open.trace.entries()){
        close(p.drag,sealed.trace[i].drag)
        assert.ok(p.deficit<=sealed.trace[i].deficit+1e-9)
      }
      close(P.run({...s,open:0},P.direct,d).peak,sealed.peak)
    }
  })
  test(bin+' the steady rule and its counterexamples remain testable',()=>{
    const case1=testLimit(m,P.direct,P.flat)
    assert.equal(case1.breakout,0);assert.equal(case1.estimate,1)
    assert.ok(case1.critical>0&&case1.critical<100)
    assert.equal(testLimit({...m,drag:100},P.direct,P.flat).breakout,1)
  })
}
test('No synthetic effect from losing an already closed path',()=>{
  const m={...P.midpoint('kitchen'),wrinkle:0,regather:1}
  const a=P.run(m,{method:'regather',speed:100}),b=P.run(m)
  close(a.peak,b.peak);close(a.line,b.line);close(a.seconds-b.seconds,.8)
  assert.throws(()=>P.run(m,{method:'unknown',speed:80}),/Unknown/)
})
