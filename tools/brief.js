'use strict';
// Offline print layout. The form utility adds 100 blank cells for clean paired pulls.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.resolve(root,name));
const edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const executablePath=process.env.BROWSER_BIN||(fs.existsSync(edge)?edge:undefined);
async function brief(){
  const dir=path.join(root,'output/pdf');
  let page=read('site/brief.html').toString('utf8')
    .replace('font:source','data:font/woff2;base64,'+read('site/SourceSerif4-Regular.woff2').toString('base64'))
    .replace(/chart:([a-z-]+)/g,(_,name)=>'data:image/svg+xml;base64,'+read('figures/'+name+'.svg').toString('base64'));
  const rows=read('examples/blank.csv').toString('utf8').trim().split('\n').slice(1).map(x=>x.split(',').slice(3,6));
  const browser=await chromium.launch({executablePath,headless:true,chromiumSandbox:true});
  try{
    const tab=await browser.newPage({offline:true,viewport:{width:794,height:1123}});
    await tab.emulateMedia({media:'print'});
    await tab.setContent(page,{waitUntil:'load'});
    const {checks,cells}=await tab.evaluate(async rows=>{
      const table=document.querySelector('.form'),body=table.querySelector('tbody'),cells=[];
      for(const [pair,order,arm] of rows){
        const tr=body.insertRow();
        for(const value of [pair,order,arm,...Array(8).fill('')])tr.insertCell().textContent=value;
      }
      const pages=Array.from(document.querySelectorAll('section'));
      for(const [i,p] of pages.entries()){
        const head=p.querySelector('header'),foot=p.querySelector('footer');
        head.innerHTML='<span>The Bin Trap</span><span>'+p.dataset.title+'</span>';
        foot.innerHTML='<span>Open numerical study &nbsp; / &nbsp; v1.0.0</span><span>'+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; 08</span>';
      }
      await document.fonts.ready;
      await Promise.all(Array.from(document.images,image=>image.decode()));
      const origin=table.closest('section').getBoundingClientRect();
      function annotate(el,key,description,example,limit){
        const loc=el.getBoundingClientRect();
        cells.push({key,description,example,limit,rect:[loc.left-origin.left,loc.top-origin.top,loc.width,loc.height]});
      }
      const labels={bin:['Bin family','kitchen',10],contrast:['Change in B','edge',10],
        shell_g:['Mass of the moving shell in grams','1295',9],bound_gf:['Per-reading bound in gram-force','10',8]};
      for(const cell of document.querySelectorAll('[data-field]'))annotate(cell,cell.dataset.field,...labels[cell.dataset.field]);
      const info=[
        ['load_g','resting weight in grams','482',7],['peak_gf','peak in gram-force','819',7],
        ['end','done or stop','done',4],['lift','bin movement, 0 or 1','0',1],['slip','slip, 0 or 1','0',1],
        ['film','film after trial','unknown',7],['gap','visible gap','unknown',7],['seconds','duration in seconds','4.25',6]];
      for(const row of body.rows){
        const pair=row.cells[0].textContent,arm=row.cells[2].textContent;
        for(const [j,[k,label,example,max]] of info.entries()){
          annotate(row.cells[j+3],'pair_'+pair+'_'+arm+'_'+k,'Pair '+pair+', arm '+arm+', '+label,example,max);
        }
      }
      const checks=pages.map((p,i)=>({
        page:i+1,free:Math.floor(p.querySelector('footer').getBoundingClientRect().top-p.querySelector('article').getBoundingClientRect().bottom),
        overflow:p.scrollWidth>p.clientWidth+1}));
      return {checks,cells};
    },rows);
    console.table(checks);
    if(checks.length!==8||checks.some(x=>x.overflow||x.free<9))throw Error('Review the print margins.');
    const raw=await tab.pdf({format:'A4',printBackground:true,preferCSSPageSize:true,tagged:true,outline:true});
    const data=execFileSync(process.env.PYTHON||'python3',[path.join(__dirname,'forms.py'),JSON.stringify(cells),...(process.argv.includes('--proof')?['--proof']:[])],
      {input:raw,maxBuffer:20*1024*1024});
    fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'the-bin-trap.pdf'),data);
    console.log('Wrote',data.length,'bytes. Blank and filled copies checked.');
  }finally{await browser.close();}
}
brief().catch(e=>{console.error(e);process.exitCode=1});
