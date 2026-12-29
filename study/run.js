'use strict'
const {select}=require('./select')
const {evaluate,evaluateControls}=require('./evaluate')
const {challenge}=require('./robust')
const {read}=require('./lib')
const phase=process.argv[2]||'all'
if(!['select','evaluate','all'].includes(phase)) throw Error('Use select, evaluate or all')
if(phase!=='evaluate') select()
if(phase!=='select') {
  const chosen=read('selected.json')
  evaluate('holdout',chosen);evaluate('stress',chosen);evaluateControls(chosen)
  challenge(chosen)
  require('./limits').limits(chosen)
}
