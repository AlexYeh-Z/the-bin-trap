'use strict';
// Optional integration suite. The browser gets a fresh, offline context.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {sample,arms,P,read}=require('../study/lib'),Log=require('../src/log');
const root=path.resolve(__dirname,'..'),snap=process.env.SNAPSHOT_DIR;
const edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const executablePath=process.env.BROWSER_BIN||(fs.existsSync(edge)?edge:undefined);
async function main(){
  const b=await chromium.launch({executablePath,headless:true,chromiumSandbox:true});
  try{
    const p=await b.newPage({offline:true,acceptDownloads:true,reducedMotion:'no-preference',viewport:{width:1360,height:900}});
    p.setDefaultTimeout(4500);
    const errors=[],external=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',x=>{if(x.type()==='error')errors.push(x.text())});
    p.on('request',r=>{if(!/^(blob:|file:|data:)/.test(r.url()))external.push(r.url())});
    const click=id=>p.click('#'+id),txt=id=>p.innerText('#'+id);
    const eq=async(id,s)=>assert.equal(await txt(id),s,id);
    const choose=(name,val)=>p.click('[data-'+name+'="'+val+'"]');
    async function save(id){
      const [f]=await Promise.all([p.waitForEvent('download'),click(id)]);
      return fs.readFileSync(await f.path(),'utf8');
    }
    async function setRange(id,value){
      await p.locator('#'+id).evaluate((x,v)=>{x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))},String(value));
    }
    async function at(width,height=844){
      await p.setViewportSize({width,height});await p.waitForTimeout(70);
    }
    async function inspect(name){
      await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(90);
      const checks=await p.evaluate(()=>{
        const over=[...document.querySelectorAll('main,body,header,section,nav,table,footer,button,.row,.choices,.twins,td,th,.controls,.clockset')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.tagName);
        const count=['cut','plot'].map(id=>{
          const c=document.getElementById(id),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0;
          for(let j=3;j<a.length;j+=16)if(a[j]>100)ink++;
          return ink;
        });
        return {over,px:document.documentElement.scrollWidth-innerWidth,count};
      });
      assert.deepEqual(checks.over,[],(name||'viewport')+' '+p.viewportSize().width+' '+checks.over);assert.ok(checks.px<=1,name);assert.ok(checks.count.every(n=>n>300),name);
      if(name&&snap){fs.mkdirSync(snap,{recursive:true});await p.screenshot({path:path.join(snap,name+'.png'),fullPage:true})}
    }
    await p.goto(pathToFileURL(path.join(root,'index.html')).href);
    assert.deepEqual(errors,[]);await eq('clock','070 mm');await eq('playWord','Play');
    assert.equal(await p.locator('#case option').count(),513);
    assert.match(await txt('metrics'),/24\.10/);
    assert.match(await txt('log'),/No log/);
    await inspect('desktop');await at(390);await inspect('mobile');
    await click('language'); await inspect('mobile-zh');
    await at(1360,900); await inspect('desktop-zh');await click('language')
    const widths=[320,360,365,366,375,390,440,549,550,551,768,870,871,930,1024,1060,1061,1280,1512,1920]
    for(const w of widths){await at(w);await inspect()}
    await at(1280);await click('play');await eq('playWord','Pause');await p.waitForTimeout(250)
    await click('play');await eq('playWord','Play');assert.notEqual(await txt('clock'),'070 mm')
    await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(80);await eq('playWord','Step')
    await click('reset');await click('play');await eq('clock','084 mm')
    await p.locator('#slider').focus();await p.keyboard.press('ArrowRight');await eq('clock','085 mm')
    await p.keyboard.press('Home');await eq('clock','000 mm')
    for(const pos of [0,70,140]){
      await setRange('slider',pos)
      const offset=await p.evaluate(x=>{
        const slider=document.querySelector('#slider'),plot=document.querySelector('#plot')
        const at=e=>e.getBoundingClientRect(),left=(plot.clientWidth<420?12:13)*2.4
        return Math.abs(at(slider).left+9+(slider.clientWidth-18)*x/140-at(plot).left-left-(plot.clientWidth-left-12)*x/140)
      },pos)
      assert.ok(offset<1)
    }
    assert.deepEqual(await p.locator('.jumps button').allTextContents(),['Start','Direct peak','Direct lift','End'])
    await choose('at','lift');await eq('baseA','Lift threshold met')
    await choose('at','end');await eq('clock','140 mm')
    await choose('at','peak');await eq('pullA','24.1')
    await click('exception');await eq('caseNote','Holdout case 178. The two pulls use the same bin, liner and load.')
    assert.match(await txt('finding'),/Less hand force/)
    await click('exception');assert.match(await txt('caseNote'),/246/)
    await click('exception');await click('exception');assert.match(await txt('finding'),/rounding/)
    await choose('bin','round');await click('exception');assert.match(await txt('caseNote'),/27\./)
    assert.match(await txt('finding'),/trial alone/)
    await choose('arm','both');const retained=await p.inputValue('#open')
    await click('blocked');assert.ok(await p.locator('#open').isDisabled())
    assert.equal(await p.inputValue('#open'),'0');await eq('openOut','0 %')
    assert.equal(await p.locator('#open').evaluate(e=>e.style.getPropertyValue('--ratio')),'0%')
    await click('blocked');assert.equal(await p.inputValue('#open'),retained);await click('blocked')
    await p.selectOption('#method','pinch');await setRange('speed',45);await eq('speedOut','45 mm/s')
    await p.locator('#advanced summary').click()
    await setRange('set-drag',2);await setRange('set-leak',72);await setRange('set-pinch',.25)
    await setRange('set-shell',.46);await setRange('set-load',.4);await setRange('set-wrinkle',1)
    await setRange('set-regather',.9);await setRange('set-fraction',.7)
    await p.selectOption('#distribution','stress');assert.match(await txt('summaryTitle'),/192/)
    await p.selectOption('#metric','force')
    await click('example');assert.match(await txt('log'),/4 complete/)
    await at(1360);await inspect('alternate')
    for(const width of widths){await at(width);await inspect()}
    await click('language');assert.match(await txt('log'),/中止/)
    for(const width of widths){await at(width);await inspect()}
    await at(375);await inspect('alternate-zh')
    assert.deepEqual(await p.locator('.jumps button').allTextContents(),['起点','直提峰值','直提带桶','终点'])
    await at(1360);await click('language');await click('reset')
    await setRange('set-shell',.68);assert.match(await txt('caseNote'),/Based on the midpoint example · edited/)
    await inspect('edited');await click('language');assert.match(await txt('caseNote'),/基于中点示例 · 已修改/)
    await at(390);await inspect('edited-zh');await at(1360);await click('language')
    await p.selectOption('#contrast','speed')
    assert.equal(await save('blank'),Log.blank('round','speed'))
    await p.fill('#bound','-1');assert.match(await txt('log'),/bound/)
    await p.fill('#bound','10')
    async function upload(body){await p.setInputFiles('#file',{name:'local.csv',mimeType:'text/csv',buffer:Buffer.from(body)});await p.waitForTimeout(80)}
    await upload('invalid');assert.match(await txt('log'),/heading/)
    await upload('z'.repeat(24001));assert.match(await txt('log'),/24 KB/)
    await upload(Log.blank());assert.match(await txt('log'),/No trials/)
    await upload(fs.readFileSync(path.join(root,'examples/synthetic.csv'),'utf8').replaceAll('demo,','field,'))
    assert.match(await txt('log'),/Field log/);assert.match(await txt('log'),/-0\.46/)
    await click('reset')
    const chosen=read('selected.json')
    for(const bin of ['round','kitchen']){
      await choose('bin',bin)
      const cases=sample('holdout',bin)
      for(const id of [1,201,512]) {
        await p.selectOption('#case',String(id))
        for(const arm of ['action','duct','both']){
          await choose('arm',arm)
          const [a,d]=arms(chosen[bin])[arm],r=P.run(cases[id-1],a,d)
          assert.equal(await p.locator('#metrics tr:first-child td:last-child').textContent(),r.peak.toFixed(2))
        }
      }
    }
    const model=await save('save'),lines=model.trim().split('\n')
    assert.equal(lines.length,2051);assert.match(lines.at(-1),/^kitchen,512,0,B,/)
    const index=lines[0].split(',').indexOf('force')
    const max=Math.max(...lines.slice(1026).map(l=>+l.split(',')[index]))
    assert.equal(max.toFixed(2),await p.locator('#metrics tr:first-child td:last-child').textContent())
    await click('restore');await click('reset');await eq('clock','070 mm')
    assert.deepEqual(external,[]);assert.deepEqual(errors,[])
    console.log('Offline browser checks passed at '+widths.length+' widths. Both languages, saved model, log states, replay, keyboard and reduced motion. No requests.')
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
