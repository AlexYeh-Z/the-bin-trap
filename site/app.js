'use strict'
const P=globalThis.Pull,Log=globalThis.BinLog,D=plotter(P)
const $=id=>document.getElementById(id),on=(id,type,fn)=>$(id).addEventListener(type,fn)
const all=selector=>Array.from(document.querySelectorAll(selector))
const text=(id,msg)=>{$(id).textContent=msg}
const state={cn:false,bin:'kitchen',arm:'action',metric:'R',id:0,x:70}
const tr=(en,zh)=>state.cn?zh:en
const name=()=>tr(state.bin==='kitchen'?'Kitchen bin':'Round bin',state.bin==='kitchen'?'厨房长方桶':'小圆桶')
const fmt=(v,n=1)=>v.toFixed(n)
const signed=(v,n)=>v===null?'—':(v>0?'+':'')+fmt(v,n)
const runs=()=>state.runs
const stroke=()=>P.spec.bins[state.bin].stroke
const choice=()=>study.chosen[state.bin]
const action=()=>state.arm==='duct'?P.direct:state.action
const duct=()=>state.arm==='action'?P.flat:{...choice().duct,blocked:state.blocked}
const tip=()=>state.arm==='both'?tr('Both changes','两者一起'):state.arm==='duct'?
  (state.blocked?tr('Sealed','封闭气道'):tr('Channels','通气道')):state.action.method==='regather'?
  tr('Air, then gather','进气后拢宽'):state.action.method==='pinch'?tr('One side','单侧捏提'):
  tr('Broad grip','拢宽提起')
const pcts=['wrinkle','regather','pinch','fraction']
const fields=[
  ['shell','Bin mass','桶质量','kg',.001],['load','Bag + load','袋和载荷','kg',.001],
  ['drag','Wall drag','桶壁阻力','N',.01],['leak','Existing air path','已有等效气路','mm²',1],
  ['fraction','Sealed area','密封面积占比','%',.01],['wrinkle','Gap retained at start','起始缝隙保留率','%',.01],
  ['regather','Regathered width','再拢宽后宽度比','%',.01],['pinch','One-sided width','单侧捏提宽度比','%',.01]]
function setRange(input) {
  input.style.setProperty('--ratio',100*(+input.value-Number(input.min))/(input.max-input.min)+'%')
}
function controlInputs() {
  const s=state.s, bin=P.spec.bins[s.bin]
  $('sliders').replaceChildren()
  for(const [k,en,zh,unit,step] of fields){
    const el=document.createElement('div'),id='set-'+k
    el.innerHTML=`<label for="${id}">${tr(en,zh)}<output id="v-${k}" for="${id}"></output></label><input type="range" id="${id}">`
    $('sliders').append(el)
    const [min,max]=(bin.ranges[k]||P.spec.common[k])
    const input=$(id)
    input.min=min;input.max=max;input.step=step;input.value=s[k]
    function update(){
      text('v-'+k,(pcts.includes(k)?Math.round(100*s[k]):s[k].toFixed(step===1?0:step===.01?2:3))+' '+unit)
      setRange(input)
    }
    update()
    input.addEventListener('input',()=>{s[k]=+input.value;state.edited=true;update();solve()})
  }
}
function populate(){
  const cs=$('case')
  cs.replaceChildren(new Option(tr('Midpoint','中点示例'),'0'))
  for(let i=1;i<=512;i++)cs.add(new Option(tr('Case ','算例 ')+i,String(i)))
  cs.value=state.id
}
function sample(bin,id){
  return id?{...study.cases[bin][id-1]}:P.midpoint(bin)
}
function loadCase(id=0,arm=state.arm){
  state.id=id;state.s=sample(state.bin,id);state.action={...choice().action}
  state.arm=arm;state.edited=false;state.blocked=false
  state.x=stroke()/2
  $('case').value=id;$('slider').max=stroke()
  controlInputs();solve()
}
function rows(id,data){
  $(id).replaceChildren()
  for(const [key,...values] of data){
    const row=document.createElement('tr')
    for(const [i,val] of [key,...values].entries()){
      const cell=document.createElement(i?'td':'th')
      if(!i)cell.scope='row'
      cell.textContent=val
      row.append(cell)
    }
    $(id).append(row)
  }
}
function firstMovement(r){
  if(r.cross===null)return tr('None','未达到')
  return r.cross<.001?tr('At start','起点'):r.cross.toFixed(1)
}
function overview(){
  const set=$('distribution').value
  const values=study[set][state.bin],n=values.direct.n
  const labels=[['direct','Direct','直接提'],['action','Technique','提法'],['duct','Channels','通气道'],
    ['blocked','Sealed','封闭气道'],['both','Both','一起']]
  rows('averages',labels.map(([k,en,zh])=>{
    const v=values[k]
    return [tr(en,zh),fmt(v.peak.mean,2),v.crossings,fmt(v.line.mean,3)]
  }))
  text('summaryTitle',name()+' · '+n+tr(' cases',' 组'))
  text('summaryNote',tr('Mean peak pull, count meeting the lift threshold and mean peak film load. These use the original picks even if you change the sliders.',
    '模拟峰值拉力均值、达到带桶阈值的组数、袋膜峰值线载荷均值。此表使用原筛选方案，不随滑块改变。'))
  text('mixture',tr(`In ${values.duct.peak.worse} of ${n} cases, adding channels raised the peak pull. A new strip can add wall drag even while it admits air.`,
    `${n} 组中有 ${values.duct.peak.worse} 组加入通气道后拉力峰值反而升高。通气条能补气，也可能增加贴壁阻力。`))
}
function labelChoices(){
  for(const key of ['arm','bin'])for(const el of all('[data-'+key+']'))el.setAttribute('aria-pressed',el.dataset[key]===state[key])
  text('blank',tr('Blank CSV · ','空白 CSV · ')+name())
  text('trialName',tip())
  const a=state.action,d=choice().duct
  $('actionInfo').hidden=state.arm==='duct';$('designInfo').hidden=state.arm==='action'
  $('speed').value=a.speed;$('method').value=a.method;$('open').value=state.blocked?0:Math.round(state.s.open*100)
  $('blocked').checked=state.blocked;$('open').disabled=state.blocked
  text('speedOut',a.speed+' mm/s')
  text('openOut',state.blocked?'0 %':Math.round(state.s.open*100)+' %')
  for(const k of ['speed','open'])setRange($(k))
  const ask={straight:tr('Gather broadly. Only the speed changes from the direct pull at 100 mm/s.',
    '拢宽均匀提起。与直接提的 100 毫米/秒相比，只改变速度。'),
    regather:tr('Draw one slack edge inward, then gather broadly. The model lets the gap close as the bag rises.',
      '把一侧松弛袋膜轻拢向内，再拢宽提起。模型中缝隙随提起逐渐闭合。'),
    pinch:tr('A narrow grip keeps a gap open and concentrates the load. Model comparison only.',
      '单侧捏提维持了缝隙，也让受力更集中。仅用于模拟对照。')}
  text('actionNote',ask[a.method])
  text('ductNote',tr(`${d.count} × ${d.width} by ${d.depth} mm inside. A seal stops the extra air path but keeps the same contact.`,
    `共 ${d.count} 道，内截面 ${d.width} × ${d.depth} 毫米。封堵只关闭额外气路，保留同样的接触。`))
  text('caseNote',(state.id?tr('Holdout case ','留出算例 ')+state.id:(state.edited?tr('Based on the midpoint example','基于中点示例'):tr('All inputs at their midpoints','各输入取区间中点')))+
    (state.edited?tr(' · edited',' · 已修改'):'')+tr('. The two pulls use the same bin, liner and load.','。两侧使用相同桶、袋和载荷。'))
}
function solve(){
  stop()
  const s=state.s
  state.runs=[P.run(s,P.direct,P.flat,{trace:true}),P.run(s,action(),duct(),{trace:true})]
  const [a,b]=runs()
  labelChoices()
  rows('metrics',[
    [tr('Peak pull (N)','峰值拉力（牛）'),fmt(a.peak,2),fmt(b.peak,2)],
    [tr('First lift (mm)','带桶位置（毫米）'),firstMovement(a),firstMovement(b)],
    [tr('Film peak (N/mm)','线载荷（牛/毫米）'),fmt(a.line,3),fmt(b.line,3)],
    [tr('Start + pull (s)','用时（秒）'),fmt(a.seconds,2),fmt(b.seconds,2)]
  ])
  const higher=b.peak>a.peak+.005,mixed=b.peak<a.peak-1e-8&&b.line>a.line+1e-8
  text('finding',mixed&&(fmt(a.peak,2)===fmt(b.peak,2)||fmt(a.line,3)===fmt(b.line,3))?tr(
    'Before rounding, pull falls and load per width rises. The difference is small enough to hide in this table.',
    '取整前拉力下降、线载荷上升。差异很小，表中可能看起来相同。'):mixed?tr('Less hand force, more load per millimetre. A narrower grip accounts for the difference. Inspect the bag for damage.',
    '省了手上的力，每毫米袋膜却更吃力。受力估算不能判断是否破袋。'):
    !a.moved&&b.moved?tr('The trial alone reaches the lift threshold. Check speed and wall drag.','改变后反而达到了带桶阈值，检查增加的桶壁阻力。'):
    higher?tr('This setup needs more pull. Check the speed and the contact penalty.','这一组更费力。请比较速度和额外的接触阻力。'):
    b.moved?tr('The trial still reaches the lift threshold. Extra air cannot release a stuck cuff.','对照仍达到带桶阈值。补气无法松开被卡住的袋口。'):
    a.moved?tr('Only the direct pull reaches the lift threshold. Film load describes force per width, not tear probability.','只有直接提达到带桶阈值。线载荷表示每毫米受力，不能预测破袋概率。'):
    tr('Neither pull reaches lift-off. Film load describes force per width and cannot predict tears.','两次都没有达到带桶阈值。线载荷表示每毫米受力，不能预测破袋。'))
  if(runs().some(r=>Math.abs(r.reaction/r.threshold-1)<=.10)){
    $('finding').append(document.createTextNode(tr(' One or both bin forces peak within 10% of lift-off.',' 至少一侧距带桶阈值在 10% 以内。')))
  }
  text('params',tr(`${name()} · ${stroke()} mm stroke · ${fmt(s.shell,3)} kg shell · ${fmt(s.load,3)} kg loaded bag · ${fmt(b.grip,0)} mm sharing the trial pull`,
    `${name()} · 行程 ${stroke()} 毫米 · 桶 ${fmt(s.shell,3)} 千克 · 袋与载荷 ${fmt(s.load,3)} 千克 · 对照承力宽度 ${fmt(b.grip,0)} 毫米`))
  $('metric').value=state.metric
  $('metric').dispatchEvent(new Event('change'))
  overview()
}
function canvas(id,draw){
  const el=$(id),w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  const ratio=Math.min(window.devicePixelRatio||1,3)
  const px=Math.round(w*ratio),py=Math.round(h*ratio)
  if(el.width!==px)el.width=px
  if(el.height!==py)el.height=py
  const c=el.getContext('2d')
  c.setTransform(px/w,0,0,py/h,0,0);c.clearRect(0,0,w,h)
  draw(c,w,h)
}
function jumps(){
  const a=runs()[0]
  return {start:0,peak:a.at,lift:a.cross,end:stroke()}
}
function paint(){
  if(!state.runs)return
  const x=state.x
  $('slider').value=Math.round(x);setRange($('slider'))
  text('clock',String(Math.round(x)).padStart(3,'0')+' mm')
  const map=jumps()
  for(const btn of all('[data-at]')){
    const v=map[btn.dataset.at];btn.disabled=v===null
    btn.setAttribute('aria-pressed',v!==null&&Math.abs(v-x)<.001)
  }
  const alt=[]
  runs().forEach((r,j)=>{
    const s=D.point(r,x),id=j?'B':'A'
    text('pull'+id,fmt(s.force))
    const label=r.cross!==null&&x>=r.cross?tr('Lift threshold met','已达到带桶阈值'):tr('Below threshold','未达到带桶阈值')
    text('base'+id,label)
    alt.push(label+' · '+tr('pull','拉力')+' '+fmt(s.force,2)+' N · '+tr('bin','桶受力')+' '+fmt(s.R,2)+' N · '+fmt(s.line,3)+' N/mm')
  })
  text('dynamic',alt.join(' / '))
  canvas('cut',(c,w,h)=>runs().forEach((r,j)=>D.section(c,state.bin,r,j?duct():P.flat,x,(.25+.5*j)*w,0,w/2,h,j?D.col.teal:D.col.old)))
  canvas('plot',(c,w,h)=>{
    const {left,right}=D.plot(c,runs(),x,state.metric,{X:0,Y:0,W:w,H:h},state.cn)
    $('slider').style.marginLeft=(left-9)+'px'
    $('slider').style.width=(w-left-right+18)+'px'
  })
}

const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let animation=0,logText='',fileError=false,readSeq=0
function playWord(){
  text('playWord',reduce.matches?tr('Step','步进'):animation?tr('Pause','暂停'):tr('Play','播放'))
  $('playIcon').setAttribute('d',animation?'M1 1H5V15H1ZM8 1H12V15H8Z':'M1 1L12 8 1 15Z')
}
function stop(){
  if(animation)cancelAnimationFrame(animation)
  animation=0;playWord()
}
function jump(x){
  stop();state.x=Math.max(0,Math.min(stroke(),x));paint()
}
function play(){
  if(animation){stop();return}
  const reduced=reduce.matches
  if(reduced){jump(state.x>=stroke()?0:Math.min(stroke(),state.x+stroke()*.1));return}
  const start=performance.now(),from=state.x>=stroke()?0:state.x
  function tick(now){
    state.x=Math.min(stroke(),from+stroke()*(now-start)/9000)
    paint()
    if(state.x<stroke())animation=requestAnimationFrame(tick)
    else stop()
  }
  animation=requestAnimationFrame(tick)
  playWord()
}
function save(name,value){
  const url=URL.createObjectURL(new Blob([value],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function saveTraces(){
  const keys=Object.keys(runs()[0].trace[0])
  const data=['bin,case,edited,side,method,peakSpeed,channels,blocked,crossed,'+keys.join(',')]
  runs().forEach((r,i)=>{
    const a=i?action():P.direct,h=i?duct():P.flat
    for(const t of r.trace)data.push([state.bin,state.id,Number(state.edited),i?'B':'A',a.method,a.speed,h.count,Number(!!h.blocked),
      Number(r.moved&&t.x>=r.cross),...keys.map(k=>+t[k].toFixed(8))].join(','))
  })
  save('model-'+state.bin+'-'+state.id+'.csv',data.join('\n')+'\n')
}
function logView(){
  $('log').replaceChildren()
  const note=(message,err=false)=>{
    const el=document.createElement('p')
    el.textContent=message
    if(err)el.className='error'
    $('log').append(el)
  }
  if(fileError)return note(tr('Cannot read this file. Choose a local CSV under 24 KB.','无法读取，请选择小于 24 KB 的本地 CSV。'),true)
  if(!logText)return note(tr('No log open. Try the six-pair example first.','还没有记录。可先试试六对示例。'))
  try{
    const result=Log.analyze(logText,$('bound').valueAsNumber,state.cn)
    const r=result
    note((r.source==='demo'?tr('Synthetic example','模拟示例'):tr('Field log','实测记录'))+' · '+r.bin+' / '+r.contrast+' · '+
      tr(`${r.total} attempts, ${r.pairs.length} pairs, ${r.stopped} pairs with stops.`,
        `共 ${r.total} 次，配成 ${r.pairs.length} 对，其中 ${r.stopped} 对有中止。`))
    const table=document.createElement('table')
    table.innerHTML=`<thead><tr><th>${tr('Attempts','试次')}</th><th>A</th><th>B</th></tr></thead><tbody id="observed"></tbody>`
    $('log').append(table)
    rows('observed',[['n','Attempts','尝试次数'],['stop','Stopped','中止'],['lift','Bin moved','带桶'],['slip','Slip','滑脱'],
      ['damaged','Holes or tears','穿孔或撕裂'],['mark','Marks','拉白或印痕'],['unknown','Film unchecked','未检查袋膜'],['held','Gap held','缝隙维持'],
      ['closed','Gap closed','缝隙闭合']].map(([k,en,zh])=>[tr(en,zh),r.A[k],r.B[k]]))
    if(r.A.negative||r.B.negative)note(tr('A peak falls below resting weight. Check units and peak capture.','有峰值小于静重，请检查单位和采样。'),true)
    if(r.paired)note(tr(`Mean excess pull B minus A is ${signed(r.mean,2)} N over ${r.paired} complete, measured pairs. With a ±${fmt(r.limit,2)} N bound, ${r.lower} lower, ${r.uncertain} unresolved, ${r.higher} higher.`,
      `${r.paired} 对完成且有读数的超额拉力差 B 减 A 平均为 ${signed(r.mean,2)} 牛。按 ±${fmt(r.limit,2)} 牛界限，降低 ${r.lower} 对，无法判断 ${r.uncertain} 对，升高 ${r.higher} 对。`))
    else note(tr('No pair has two completed pulls with both readings. Event counts are retained.','暂无两次都完成且读数齐全的配对，事件计数已保留。'))
    note(tr('The force comparison omits stops and missing readings. Easier cases can dominate it. The bound covers four readings and cannot correct a missed peak.',
      '拉力差排除了中止和缺测，可能偏向容易完成的试次。误差界限覆盖四次读数，不能补救漏掉的峰值。'))
  }catch(e){note(e.message,true)}
}
async function importLog(){
  const f=$('file').files[0],seq=++readSeq
  fileError=false;logText=''
  if(!f)return logView()
  text('log',tr('Reading…','读取中…'))
  try{
    if(f.size>24000)throw Error()
    const source=await f.text()
    if(seq!==readSeq)return
    if(!source.trim())throw Error()
    logText=source
  }catch{if(seq===readSeq)fileError=true}
  if(seq===readSeq)logView()
}
function counter(){
  const flag=state.bin==='round'?'duct':'action',ids=study.exceptions[state.bin]
  const next=ids[(ids.indexOf(state.id)+1)%ids.length]
  state.metric=flag==='duct'?'R':'line'
  loadCase(next,flag)
  jump(runs()[flag==='duct'?1:0].at)
  $('lab').scrollIntoView({block:'start'})
}
function translate(){
  document.documentElement.lang=state.cn?'zh-Hans':'en'
  document.title=tr('The Bin Trap · Liner lab','垃圾桶陷阱 · 提袋实验')
  text('language',tr('中文','English'));$('language').lang=tr('zh-Hans','en')
  for(const el of all('[data-en]'))el.textContent=el.dataset[state.cn?'zh':'en']
  const labels=[['.brand','Back to top','回到最上方'],['.figure','Model comparison','模拟对比'],['.controls','Change the trial','改变试验条件'],
    ['#sizes','Bin shape','桶型'],['#cut','Two bin sections','两个桶的剖面'],['#plot','Two model traces','两条模型曲线'],
    ['#slider','Travel in mm','提起距离（毫米）'],['.jumps','Direct pull landmarks','直接提的关键位置'],
    ['#changes','Trial','对照方案'],['#metric','Chart variable','曲线指标'],['#distribution','Scenario set','模拟条件分组']]
  for(const [sel,en,zh] of labels)document.querySelector(sel).setAttribute('aria-label',tr(en,zh))
  populate();controlInputs();solve();logView()
}
for(const el of all('[data-bin]'))el.addEventListener('click',()=>{
  if(state.bin===el.dataset.bin)return
  state.bin=el.dataset.bin;state.metric='R';loadCase(0)
})
for(const el of all('[data-arm]'))el.addEventListener('click',()=>{state.arm=el.dataset.arm;solve()})
for(const el of all('[data-at]'))el.addEventListener('click',()=>jump(jumps()[el.dataset.at]))
on('language','click',()=>{state.cn=!state.cn;translate()})
on('method','change',()=>{state.action.method=$('method').value;state.edited=true;solve()})
on('speed','input',()=>{state.action.speed=+$('speed').value;state.edited=true;solve()})
on('open','input',()=>{state.s.open=$('open').value/100;state.edited=true;solve()})
on('blocked','change',()=>{state.blocked=$('blocked').checked;state.edited=true;solve()})
on('metric','change',()=>{
  state.metric=$('metric').value
  $('airNote').classList.toggle('dots',state.metric==='R')
  text('airNote',state.metric==='R'?tr('Bin weight ','桶重 ')+fmt(runs()[0].threshold)+' N':
    state.metric==='line'?tr('Force per width','单位宽度拉力'):tr('Includes load','含载荷'))
  paint()
})
on('slider','input',()=>jump(+$('slider').value))
on('reset','click',()=>{state.metric='R';loadCase(0,'action')})
on('restore','click',()=>loadCase(state.id))
on('play','click',play)
on('case','change',()=>loadCase(+$('case').value))
on('distribution','change',overview)
on('exception','click',counter)
on('save','click',saveTraces)
on('example','click',()=>{readSeq++;$('file').value='';fileError=false;logText=study.log;logView()})
on('file','change',importLog)
on('bound','input',logView)
on('blank','click',()=>save('field-'+state.bin+'-'+$('contrast').value+'.csv',Log.blank(state.bin,$('contrast').value)))
reduce.addEventListener('change',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
new ResizeObserver(paint).observe(document.querySelector('.figure'))
document.fonts.ready.then(paint)
loadCase()
translate()
