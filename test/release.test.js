'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const text=f=>fs.readFileSync(f,'utf8')
test('Published pages point to study files and valid internal headings',()=>{
  const files=['README.md','CONTRIBUTING.md','models/README.md',...fs.readdirSync('docs').filter(n=>n.endsWith('.md')).map(n=>'docs/'+n)]
  for(const file of files){
    const body=text(file)
    for(const m of body.matchAll(/\]\(([^)\n]+)\)/g)){
      const url=m[1]
      if(url.startsWith('https://')){assert.ok(new URL(url).hostname);continue}
      if(url.startsWith('#')){
        const slug=s=>s.toLowerCase().trim().replace(/[^\w -]/g,'').replaceAll(' ','-')
        assert.ok(body.split('\n').some(x=>x.startsWith('## ')&&'#'+slug(x.slice(3))===url),url)
      }else{
        const target=path.resolve(path.dirname(file),decodeURIComponent(url.split('#')[0]))
        assert.ok(target.startsWith(process.cwd()+path.sep)&&fs.existsSync(target),file+' '+url)
      }
    }
  }
  for(const webp of ['round-action','round-duct','kitchen-action','kitchen-duct'])
    assert.ok(text('README.md').includes('media/'+webp+'.webp'))
})
test('Movies carry a numerical origin and consistent timeline',()=>{
  const movies=fs.readdirSync('media').filter(f=>f.endsWith('.webp'))
  assert.equal(movies.length,4)
  for(const f of movies){
    const b=fs.readFileSync('media/'+f),timing=[]
    assert.equal(b.toString('ascii',0,4),'RIFF')
    assert.equal(b.readUInt32LE(4)+8,b.length)
    assert.equal(b.toString('ascii',8,12),'WEBP')
    let xmp=''
    for(let pos=12;pos<b.length;){
      const size=b.readUInt32LE(pos+4),tag=b.toString('ascii',pos,pos+4)
      assert.ok(pos+8+size<=b.length)
      if(tag==='ANMF')timing.push(b.readUIntLE(pos+20,3))
      if(tag==='XMP ')xmp=b.toString('utf8',pos+8,pos+8+size)
      pos+=8+size+(size&1)
    }
    assert.equal(timing.length,81)
    assert.ok(timing.every(n=>n>=75))
    assert.deepEqual([timing[0],timing[40],timing[80]],[1400,1700,2200])
    assert.match(xmp,/the-bin-trap\/blob\/v1\.0\.0\/tools\/movies\.js/)
  }
})
test('The local reader carries the whole model, translations and licenses',()=>{
  const page=text('index.html')
  for(const name of ['src/pull.js','src/log.js','site/draw.js','site/app.js','site/OFL.txt','LICENSE'])
    assert.ok(page.includes(text(name)),name)
  assert.ok(page.includes("connect-src 'none'"))
  assert.ok(page.includes('data:font/woff2;base64,'))
  assert.doesNotMatch(page,/@@(JS|CSS|FONT)@@|<(script|iframe|img)[^>]* src=/i)
  assert.ok(page.includes('垃圾桶陷阱') && page.includes('The Bin Trap'))
  const pdf=fs.readFileSync('output/pdf/the-bin-trap.pdf')
  assert.equal(pdf.toString('ascii',0,5),'%PDF-')
  assert.ok(pdf.includes('/AcroForm'))
})
