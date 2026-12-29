// Field records never feed the synthetic model. Use only the fixed vocabulary.
(function (root,factory) {
  const log = factory()
  if(typeof module==='object' && module.exports) module.exports=log
  else root.BinLog=log
})(globalThis,function(){
  'use strict'
  const header='source,bin,contrast,pair,order,arm,load_g,peak_gf,end,lift,slip,film,gap,seconds'
  const orders=['AB','BA','BA','AB','AB','BA']
  const bins=['round','kitchen'], contrasts=['speed','edge','combo','channel','sham']
  function blank(bin='round',contrast='edge') {
    if (!bins.includes(bin)||!contrasts.includes(contrast)) throw Error('Unknown trial')
    const lines=[header]
    orders.forEach((o,i)=>{for (const a of o)lines.push(['field',bin,contrast,i+1,o,a,...Array(8).fill('')].join(','))})
    return lines.join('\n')+'\n'
  }
  function parse(text,cn=false) {
    function check(ok,en,zh,line=0){
      if(!ok) throw Error((line?(cn?'第 '+line+' 行 · ':'Row '+line+' · '):'')+(cn?zh:en))
    }
    check(typeof text==='string'&&text.length<=24000,'Use a file under 24,000 characters.','文件最多 24,000 字符。')
    const [top,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
    check(top===header && lines.length===12,'Keep the heading and all 12 template rows. Leave unused cells blank.','保留模板表头和全部 12 行，不做的试次留空。')
    const rows=[]
    let study=''
    lines.forEach((line,i)=>{
      const f=line.split(',').map(s=>s.trim()),n=i+2
      const [source,bin,contrast,pair,order,arm,load,peak,end,lift,slip,film,gap,seconds]=f
      const p=Math.floor(i/2)
      check(f.length===14 && pair===String(p+1) && order===orders[p] && arm===order[i%2],
        'Check the columns and order against the blank file.','请核对列数和配对顺序。',n)
      if(!i)study=f.slice(0,3).join(',')
      check(['field','demo'].includes(source)&&bins.includes(bin)&&contrasts.includes(contrast)&&study===f.slice(0,3).join(','),
        'Keep one source, bin and contrast throughout.','整张表只用一种数据来源、桶型和对照。',n)
      if(f.slice(6).every(x=>!x))return
      check(['done','stop'].includes(end)&&['0','1'].includes(lift)&&['0','1'].includes(slip),
        'Use done or stop, then 0 or 1 for lift and slip.','请填 done 或 stop，带桶和滑脱各填 0 或 1。',n)
      check(['ok','mark','hole','tear','unknown'].includes(film)&&['held','closed','none','unknown'].includes(gap),
        'Use a film and a gap code from the key.','请按说明填写袋膜和缝隙代码。',n)
      check(end!=='done'||(lift==='0'&&slip==='0'&&!['hole','tear'].includes(film)),
        'Use stop for movement, a slip, a hole or a tear.','带桶、滑脱、穿孔或撕裂时须记为 stop。',n)
      function number(str) {
        if(!str)return null
        check(/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(str)&&Number(str)>0&&Number(str)<=100000,
          'Use positive numbers without units or leave the reading blank.','请输入不带单位的正数，未测量留空。',n)
        return Number(str)
      }
      const weight=number(load), reading=number(peak), elapsed=number(seconds)
      const failed=end!=='done'
      const net=failed||weight===null||reading===null ? null : (reading-weight)*.00980665
      rows.push({source,bin,contrast,pair:p+1,order,arm,weight,reading,end,lift:+lift,slip:+slip,film,gap,elapsed,net})
    })
    check(rows.length>0,'No trials yet. Fill in one row or open the example.','尚无记录。请填写至少一行或查看示例。')
    return rows
  }
  function analyze(text,bound=10,cn=false) {
    const rows=parse(text,cn)
    if(!Number.isFinite(bound)||bound<0||bound>10000)
      throw Error(cn?'单次误差界限须为 0 至 10000 克力。':'Set a reading bound from 0 to 10,000 gf.')
    const {source,bin,contrast}=rows[0]
    const out={source,bin,contrast,total:rows.length,bound,limit:4*.00980665*bound}
    for(const arm of ['A','B']) {
      const trials=rows.filter(r=>r.arm===arm), count=f=>trials.filter(f).length
      out[arm]={n:trials.length,stop:count(r=>r.end==='stop'),lift:count(r=>r.lift),slip:count(r=>r.slip),
        mark:count(r=>r.film==='mark'),damaged:count(r=>['hole','tear'].includes(r.film)),
        unknown:count(r=>r.film==='unknown'),held:count(r=>r.gap==='held'),closed:count(r=>r.gap==='closed'),
        negative:count(r=>r.net!==null&&r.net<0)}
    }
    const pairs=[]
    for(let p=1;p<=6;p++) {
      const find=arm=>rows.find(r=>r.arm===arm&&r.pair===p)
      const a=find('A'),b=find('B')
      if(!a||!b)continue
      const censored=a.end==='stop'||b.end==='stop'
      const delta=a.net===null||b.net===null?null:b.net-a.net
      const dt=censored||!a.elapsed||!b.elapsed?null:b.elapsed-a.elapsed
      pairs.push({pair:p,order:a.order,censored,delta,dt,lift:b.lift-a.lift})
    }
    const force=pairs.map(x=>x.delta).filter(x=>x!==null)
    const average=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null
    return {...out,pairs,stopped:pairs.filter(x=>x.censored).length,
      paired:force.length,mean:average(force),uncertain:force.filter(x=>Math.abs(x)<=out.limit+1e-10).length,
      lower:force.filter(x=>x < -out.limit-1e-10).length,higher:force.filter(x=>x>out.limit+1e-10).length,
      meanTime:average(pairs.map(x=>x.dt).filter(x=>x!==null))}
  }
  return {header,orders,bins,contrasts,blank,parse,analyze}
})
