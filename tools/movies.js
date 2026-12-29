'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const P=require('../src/pull'),D=require('../site/draw')(P),selected=require('../data/selected.json')
const {col,txt,section,box,point,plot,path:stroke}=D
const root=path.resolve(__dirname,'..'),W=904,H=734
const times=Array.from({length:81},(_,i)=>i/80)
const delay=times.map(t=>t===1?2200:t===0?1400:t===.5?1700:t===.25||t===.75?450:75)
function digits(c,value,x,y,step,size,ink){
  for(let i=0;i<value.length;i++)txt(c,value[i],x+step*i,y,size,ink,'center',700)
}
function scene(bin,kind) {
  const m=P.midpoint(bin),cfg=P.spec.bins[bin],chosen=selected[bin],act=kind==='action'
  const a=act?chosen.action:P.direct,d=act?P.flat:chosen.duct
  const pair=[P.run(m,P.direct,P.flat,{trace:true}),P.run(m,a,d,{trace:true})]
  const canvas=createCanvas(W,H),c=canvas.getContext('2d')
  const title=(bin==='round'?'Small round':'Kitchen rectangle')+'   /   '+(act?'Technique':'Air path')
  const names=['Direct pull',act?(bin==='round'?'Slower pull':'Air, gather, lift'):(d.count===1?'One channel':'Two channels')]
  return t=>{
    const x=t*cfg.stroke
    c.fillStyle=col.paper;c.fillRect(0,0,W,H)
    box(c,20,15,177,64,7,col.ink)
    digits(c,String(Math.round(x)).padStart(3,'0'),47,62,29,46,'white')
    txt(c,'mm',130,60,31,'#c3eae4','left',700)
    txt(c,title,218,60,36,col.ink,'left',700)
    stroke(c,[[20,95],[W-20,95]],2.2,col.ink)
    stroke(c,[[W/2,112],[W/2,456]],1.5,col.rule)
    pair.forEach((r,i)=>{
      const cx=W*(.25+.5*i),ink=i?col.teal:col.old,p=point(r,x)
      txt(c,names[i],cx,131,27,ink,'center',700)
      section(c,bin,r,i?d:P.flat,x,cx,138,420,257,ink)
      digits(c,p.force.toFixed(1).padStart(4,' '),cx-151,417,15,27,ink)
      txt(c,'N pull',cx-87,417,22,col.ink)
      txt(c,p.line.toFixed(3)+' N/mm',cx+13,417,22,col.ink,'left',600)
      const crossed=r.cross!==null&&x>=r.cross
      txt(c,crossed?'Lift threshold met at '+r.cross.toFixed(0)+' mm':'Below lift threshold',
        cx,451,21,crossed?ink:col.muted,'center',600)
    })
    stroke(c,[[20,472],[W-20,472]],1.4,col.rule)
    txt(c,'Upward force on bin (N)',24,506,24,col.ink,'left',700)
    stroke(c,[[W-304,499],[W-252,499]],2.7,col.ink,null,[3,5])
    txt(c,'Bin weight   '+pair[0].threshold.toFixed(1)+' N',W-26,506,22,col.ink,'right',600)
    plot(c,pair,x,'R',{X:12,Y:512,W:W-26,H:164},false,true)
    txt(c,'Model   /   Same travel, fixed shell. Stop a real trial at first movement.',24,714,21,col.muted)
    return canvas
  }
}
async function run(){
  const preview=process.argv.includes('--preview');
  fs.mkdirSync(path.join(root,preview?'build':'media'),{recursive:true});
  for(const k of ['round','kitchen'])for(const kind of ['action','duct']){
    const draw=scene(k,kind),id=k+'-'+kind;
    if(preview){
      for(const t of [0,.5,1])fs.writeFileSync(path.join(root,'build',id+'-'+t+'.png'),draw(t).toBuffer('image/png'));
      continue;
    }
    const page=W*H*4,px=Buffer.allocUnsafe(page*times.length);
    for(let j=0;j<times.length;j++){
      const ar=draw(times[j]).getContext('2d').getImageData(0,0,W,H).data;
      Buffer.from(ar.buffer,ar.byteOffset,ar.byteLength).copy(px,page*j);
    }
    const xmp='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'+
      '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">'+
      '<dc:source>Original numerical animation, The Bin Trap 1.0.0. Source https://github.com/AlexYeh-Z/the-bin-trap/blob/v1.0.0/tools/movies.js '+
      'with site/draw.js and src/pull.js. P.midpoint, '+k+', '+kind+'.</dc:source>'+
      '<dc:rights>MIT, The Bin Trap contributors</dc:rights></rdf:Description></rdf:RDF></x:xmpmeta>';
    const movie=await sharp(px,{raw:{width:W,height:H*times.length,pageHeight:H,channels:4}})
      .removeAlpha().withXmp(xmp).webp({lossless:true,effort:3,loop:0,delay}).toBuffer();
    const info=await sharp(movie,{animated:true}).metadata();
    if(!info.xmp?.toString().includes('tools/movies.js')||info.pages!==times.length||info.pageHeight!==H||info.delay.some((v,i)=>v!==delay[i]))throw Error('Frame mismatch');
    fs.writeFileSync(path.join(root,'media',id+'.webp'),movie);
    console.log(id,times.length,'frames',movie.length,'bytes');
  }
}
module.exports={scene,times,delay};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
