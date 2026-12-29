'use strict'
const fs=require('node:fs'),path=require('node:path')
const {P,spec,bins,base:root,read,file:source}=require('../study/lib')
const file=f=>fs.readFileSync(path.join(root,f),'utf8')
function build() {
  const chosen=read('selected.json')
  const [cols,...lines]=fs.readFileSync(source('holdout-inputs.csv'),'utf8').trim().split('\n')
  const keys=cols.split(',')
  const cases={round:[],kitchen:[]},exceptions={round:[],kitchen:[]},standout=[]
  for(const row of lines) {
    const s=Object.fromEntries(row.split(',').map((v,i)=>[keys[i],i?+v:v]))
    cases[s.bin].push(s)
    const c=chosen[s.bin],r=P.run(s)
    if(s.bin==='round'){
      if(!r.moved&&P.run(s,P.direct,c.duct).moved)exceptions.round.push(s.id)
    }else {
      const b=P.run(s,c.action)
      if(b.peak<r.peak && b.line>r.line){
        if(b.peak<r.peak-.2&&b.line>r.line*1.05)standout.push(s.id)
        else exceptions.kitchen.push(s.id)
      }
    }
  }
  exceptions.kitchen.unshift(...standout)
  for(const bin of bins)if(!exceptions[bin].length||cases[bin].length!==512)throw Error('Case count mismatch')
  const study={chosen,cases,exceptions,holdout:read('holdout.json'),stress:read('stress.json'),log:file('examples/synthetic.csv')}
  const script='(function(){\n"use strict";\nglobalThis.protocol='+JSON.stringify(spec)+';\n'+file('src/pull.js')+
    '\n;'+file('src/log.js')+'\n;'+file('site/draw.js')+'\nconst study='+JSON.stringify(study)+';\n'+file('site/app.js')+'\n})();'
  const style=file('site/styles.css').replace('@@FONT@@',fs.readFileSync(path.join(root,'site/SourceSerif4-Regular.woff2')).toString('base64'));
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  const html=file('site/page.html')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g,(_,en,zh)=>'<span data-en="'+escape(en)+'" data-zh="'+escape(zh)+'">'+escape(en)+'</span>')
    .replace(/<option value="([^"]+)">(<span data-en=[^>]+>)([^<]+)<\/span><\/option>/g,
      (_,value,span,name)=>'<option value="'+value+'"'+span.slice(5)+name+'</option>')
    .replace('</head>',()=>'<script type="text/plain" id="licenses">\n'+file('LICENSE')+'\n'+file('site/OFL.txt')+'</script>\n</head>')
    .replace('@@CSS@@',()=>style).replace('@@JS@@',()=>script);
  if(html.includes('@@')||script.toLowerCase().includes('</script'))throw Error('Template failure');
  fs.writeFileSync(path.join(process.env.BIN_OUT||root,'index.html'),html);
}
module.exports=build;
if(require.main===module)build();
