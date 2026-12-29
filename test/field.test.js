'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const Log=require('../src/log')
const log=fs.readFileSync('examples/synthetic.csv','utf8')
const demo=fs.readFileSync('examples/observer.csv','utf8')
test('The downloadable and committed templates are identical',()=>{
  assert.equal(Log.blank(),fs.readFileSync('examples/blank.csv','utf8'))
  for(const bin of Log.bins)for(const contrast of Log.contrasts) {
    const sheet=Log.blank(bin,contrast)
    assert.equal(sheet.trim().split('\n').length,13)
    assert.throws(()=>Log.analyze(sheet),/No trials/)
  }
  assert.throws(()=>Log.blank('wrong'))
})
test('Order and error bounds are paired rather than chronological',()=>{
  const x=Log.analyze('\uFEFF'+log.replaceAll('\n','\r\n'))
  assert.equal(x.paired,4);assert.equal(x.A.lift,1);assert.equal(x.B.slip,1)
  assert.deepEqual(x.pairs.map(z=>z.delta===null?null:Math.round(z.delta/.00980665)),[-115,null,-19,null,-115,63])
  assert.ok(Math.abs(x.mean+.456009225)<1e-8)
  assert.equal(x.stopped,2);assert.equal(x.lower,2);assert.equal(x.higher,1);assert.equal(x.uncertain,1)
  assert.equal(Log.analyze(log,100).uncertain,4)
  assert.equal(Log.analyze(log,115/4).uncertain,4)
})
test('A stopped value can never improve the estimate, however large',()=>{
  const changed=log.replace('755,stop','99999,stop').replace('665,stop',',stop')
  assert.deepEqual(Log.analyze(changed),Log.analyze(log))
  const events=Log.analyze(demo)
  assert.equal(events.total,4);assert.equal(events.mean,null);assert.equal(events.A.damaged,1)
  assert.equal(events.A.stop,2);assert.equal(events.paired,0)
})
test('Support unmatched trials, optional peaks and uncertainty codes',()=>{
  const partial=Log.blank().replace('AB,A,,,,,,,,','AB,A,,,done,0,0,unknown,closed,')
  const x=Log.analyze(partial)
  assert.equal(x.A.unknown,1);assert.equal(x.total,1);assert.equal(x.pairs.length,0)
  assert.equal(x.source,'field');assert.equal(x.B.n,0)
  assert.equal(Log.analyze(log.replace('790,done','300,done')).A.negative,1)
  assert.equal(Log.analyze(log.replace('790,done',',done')).paired,3)
})
test('Reject conflicting events, mixed identity, missing rows and executable content',()=>{
  for(const [from,to] of [['stop,1','done,1'],['stop,0,1','done,0,1'],['ok','hole'],['ok','tear'],
    ['ok','invalid'],['AB,A','BA,A'],['demo','field'],['edge','speed'],['round','kitchen'],
    ['420','=1+1'],['790','Infinity'],['422','-1'],['420','+420'],['420','1e4'],['none',''],['ok','<img>']]){
    assert.throws(()=>Log.analyze(log.replace(from,to)))
  }
  assert.throws(()=>Log.analyze(log.slice(0,120)))
  assert.throws(()=>Log.analyze(log,NaN))
  assert.throws(()=>Log.analyze('bad',0,true),/表头/)
  assert.throws(()=>Log.analyze('a'.repeat(24001)),/24,000/)
})
