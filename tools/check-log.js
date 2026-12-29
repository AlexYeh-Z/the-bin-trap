'use strict'
const fs=require('node:fs'),Log=require('../src/log')
const [file,perReading='10']=process.argv.slice(2)
if(!file||!perReading.trim())throw Error('node tools/check-log.js file.csv [bound_gf]')
if(fs.statSync(file).size>24000)throw Error('Use a small trial sheet')
const result=Log.analyze(fs.readFileSync(file,'utf8'),Number(perReading))
console.log(JSON.stringify(result,null,2))
