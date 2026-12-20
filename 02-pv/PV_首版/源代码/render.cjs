'use strict'
// ZEYIN / LULU — edit master, native source timing, inclusive in / exclusive out
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
function dep(name){try{return require(name)}catch{return require(path.resolve(process.execPath,'../../node_modules',name))}}
const canvas=dep('@napi-rs/canvas'),sharp=dep('sharp'),zip=dep('jszip')
const {createCanvas,loadImage,Path2D}=canvas,W=1920,H=1080
const root=path.resolve(__dirname,'../..'),story=path.join(root,'PV_分镜方案'),tmp=process.env.PV_TEMP||path.resolve(__dirname,'../work'),ff=process.env.PV_FFMPEG||'ffmpeg'
const plan=JSON.parse(fs.readFileSync(path.join(story,'逐镜时间轴.json'),'utf8').replace(/^\uFEFF/,''))
const work=createCanvas(W,H),g=work.getContext('2d'),world=createCanvas(W,H),gw=world.getContext('2d'),pixels=gw.createImageData(W,H)
const spare=createCanvas(W,H),gs=spare.getContext('2d')
const actors={canvas,root,plan},red='#FF203D',cream='#F7F5F2',black='#121214',ice='#c5c8cd'
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),out=x=>1-(1-clamp(x))**3
const R=i=>((Math.sin(i*137.8923+24.1)*43758.5453)%1+1)%1,pi=Math.PI
const at=(a,b)=>clamp((t-a)/(b-a)),on=(a,b)=>t>=a&&t<b
let poster,metal,mark,bell,bellSquare,game,redMark,stamp={},t,f,src,grain
const E=plan.type_events
function initArt(c){
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
  c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.setTransform(1,0,0,1,0,0)
}
function block(x,y,w,h,color,c=g){c.fillStyle=color;c.fillRect(x,y,w,h)}
function base(v){block(0,0,W,H,v)}
function state(draw,c=g){c.save();draw();c.restore()}
function alpha(a,draw,c=g){if(a>0)state(()=>{c.globalAlpha*=clamp(a);draw()},c)}
function clip(x,y,w,h,draw,c=g){if(w>0&&h>0)state(()=>{c.beginPath();c.rect(x,y,w,h);c.clip();draw()},c)}
function put(img,x,y,w,h=w,c=g){c.drawImage(img,x-w/2,y-h/2,w,h)}
function texture(x=0,y=0,w=W,h=H){g.drawImage(world,x,y,w,h)}
function windowed(x,y,w,h,offset=0,fade=1){clip(x,y,w,h,()=>alpha(fade,()=>texture(x+w/2-W*.53+offset,y+h/2-H*.53,W*1.06,H*1.06)))}
const measures=new Map()
function word(str,x,y,w,h,col=red,stroke=0,c=g,font='Impact'){
  if(!str||w<.2||h<.2)return
  c.save();c.font='260px '+font;c.textAlign='left';c.textBaseline='alphabetic'
  const key=font+'/'+str
  if(!measures.has(key))measures.set(key,c.measureText(str))
  const m=measures.get(key),a=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,b=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
  c.translate(x-w*.5,y-h*.5);c.scale(w/a,h/b)
  if(stroke){c.lineWidth=stroke*Math.min(a/w,b/h);c.strokeStyle=col;c.strokeText(str,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)}
  else{c.fillStyle=col;c.fillText(str,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)}
  c.restore()
}
function small(s,x,y,size=18,col=cream,align='left',weight='bold',font='Arial'){
  g.save();g.fillStyle=col;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);g.restore()
}
function hair(x,y,w,h=1,col='#f2f2ed72'){block(x,y,w,h,col)}
function cross(x,y,l=9){hair(x-l,y,2*l,1.5);hair(x,y-l,1.5,2*l)}
function mini(s,x,y,scale=1){
  if(!s)return
  small('ZEYIN    ×    LULU',x,y,16*scale,cream,'center')
  small(s,x,y+21*scale,13*scale,ice,'center','normal')
}
function meta(fields=['ZEYIN','LULU','MELODY'],bottom=true){
 const y=bottom?895:176;
 fields.forEach((a,i)=>small(a,66+(W-132)*i/(fields.length-1),y,16,'#e0dfdfc4',i===0?'left':i===fields.length-1?'right':'center','normal'))
}
function bottomRail(s='ZEYIN   ×   LULU',y=922){
 for(let i=-1;i<12;i++){small(s,i*177+58,y,14,'#f6f2eece','center');hair(129+i*177,y,19,1)}
}
function glow(x,y,w,h,col,a=1){state(()=>{g.globalCompositeOperation='lighter';g.translate(x,y);g.scale(w,h)
 let gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');g.globalAlpha=clamp(a);block(-1,-1,2,2,gr)})}
function sparks(count,velocity=1){
  state(()=>{g.globalCompositeOperation='lighter';for(let j=0;j<count;j++){
   let z=.35+R(j*7.1)**2*1.9,x=((R(j)*W+(t*29*velocity)*z)%W),y=((R(j+4)*H+H*2000-t*53*velocity*z)%H)
   g.globalAlpha=.1+.73*R(j+7)*(.55+.45*Math.sin(j+t*3.));g.save();g.translate(x,y);g.rotate(-.88+.61*R(j*3));block(0,0,z*2.55,z*.87,j%6?'#FF5B43':'#ffeada');g.restore()
  }})
}
function scar(x,y,k,progress=1){
 state(()=>{g.translate(x,y);g.scale(k,k);g.rotate(-.13)
 clip(-440,-230,845*clamp(progress),460,()=>{
 g.fillStyle=red;g.fill(new Path2D('M-409 65Q-70 -76 353 -145L216 -105L313 -114L-311 91L-252 60Z M-190 104Q-45 -18 365 -115L204 -49Q-170 56 -103 76C-54 85 191 26 260 -4L72 86L220 64L-162 157Q-235 166 -190 104Z M-338 134L304 -27L58 52Z'))
 })})
}
function glitch(p,amount=1){
 const z=f;gs.drawImage(work,0,0);state(()=>{for(let i=0;i<p;i++){
 let y=Math.floor(R(z*50+i)*H),dh=1+Math.round(R(i+z)*35),dx=Math.floor((R(i+26*z)-.5)*420*amount)
 g.drawImage(spare,0,y,W,dh,dx,y,W,dh)
 if(i%7===0){alpha(.67,()=>block(R(i)*W,y,370,dh*.15,red))}
 }})
}
function lockup(x,y,w,col=cream){
 const h=w*.175
 word('ZEYIN',x-w*.288,y,w*.421,h,col)
 word('LULU',x+w*.314,y,w*.37,h,col)
 state(()=>{g.translate(x+w*.026,y);g.rotate(pi/4);block(-w*.064,-w*.012,w*.128,w*.024,col);block(-w*.012,-w*.064,w*.024,w*.128,col)})
}
async function prepare(pk){
 if(!pk||pk===8)poster=await require('./posters.cjs')(actors)
 if(!pk||[3,7].includes(pk))metal=await require('./metal.cjs')(actors)
 let pathOf=v=>path.resolve(story,v)
 let z=await zip.loadAsync(fs.readFileSync(pathOf(plan.assets.layers)))
 let bellPng=await z.file('PNG_4096/07_Bell.png').async('nodebuffer')
 bell=await loadImage(await sharp(bellPng).trim({threshold:5}).resize(420,420,{fit:'contain',background:'#0000'}).png().toBuffer())
 const svg=fs.readFileSync(pathOf(plan.assets.logo),'utf8').replaceAll('4096" height="4096','1024" height="1024')
 mark=await loadImage(await sharp(Buffer.from(svg)).resize(1000,1000).png().toBuffer())
 redMark=await loadImage(await sharp(Buffer.from(svg.replace(/#ffffff/ig,red))).resize(1000,1000).png().toBuffer())
 game=await loadImage(pathOf(plan.assets.gameplay))
 for(let id of ['armor','frost','season','chorus']){
 let ico=await loadImage(await sharp(path.join(story,'技能图标',id+'.png')).resize(220).png().toBuffer())
 const el=createCanvas(220,220),q=el.getContext('2d');q.drawImage(ico,0,0);q.globalCompositeOperation='source-in';block(0,0,220,220,cream,q);stamp[id]=el
 }
 grain=createCanvas(640,360);let q=grain.getContext('2d'),im=q.createImageData(640,360)
 for(let i=0;i<im.data.length;i+=4){let v=R(i)*255;im.data.set([v,v,v,255],i)}q.putImageData(im,0,0)
}
function opening(n){
 if(n===1){alpha(Math.min(at(0,.64),1-at(2.4,3)),()=>lockup(960,540,365,'#ff4062'));return}
 if(n===2){alpha(Math.min(at(3,3.4),1-at(4.6,5)),()=>put(bell,960,540,178));return}
 if(n<=5){
  alpha(smooth(at(5.08,5.92)),()=>{texture();sparks(50,.85)})
  if(n===3)alpha(smooth(at(5.28,5.8)),()=>put(bell,960,540,91))
  if(n===4){word('ZEYIN',960,534,211,60,cream);small('M  E  L  O  D  Y',960,583,13,cream,'center')}
  if(n===5){let ticks=f-264;alpha(.32,()=>base('#01040B'))
   for(let j=0;j<4;j++)for(let i=0;i<7;i++){
    if(ticks<2*j)continue;let x=134+275*i+(j%2)*72,y=224+209*j
    put(stamp[(i+j)%2?'armor':'frost'],x,y,132+ticks*4)
   }if(ticks>7)glitch(6,.2)
  }return
 }
 if(n===6){
  state(()=>{g.filter='grayscale(1) contrast(2)';texture()});alpha(.5,()=>base('#000'))
  let h=900+at(10.96,11.28)*100
  word('04',1390,528,1100,h,red);word('ZEYIN',230,751,350,103);if(t>=11.12)word('SKINS',196,866,284,104);return
 }
 if(n===7){
   base(black)
   if(t<11.4){block(0,H*(1-out(at(11.24,11.36))),W,H,red);if(t>=11.36)lockup(960,540,756,black)}
   else if(t<11.68){lockup(960,540,769,red);scar(1080,555,.76,at(11.4,11.6))}
   else if(t>=11.72){for(let j=0;j<400;j++){let v=R(33+j)*421+330;let p=g.createLinearGradient(0,H-v,0,H);p.addColorStop(0,'#ff1c3d00');p.addColorStop(1,red);block(4.8*j,H-v,6,v,p)}glitch(13,.27)}
   return
 }
 texture()
 if(n===8){sparks(90,4);if(f===330)alpha(.5,()=>base(cream))}
 if(n===9){
    if(f<378){gs.drawImage(work,0,0);for(let x=0;x<1920;x+=6){let sy=120+R(x)*640;g.drawImage(spare,x,sy,6,21,x,0,7,H)}alpha(.4,()=>base(cream))}
    else {base('#08070b');glow(700,1100,760,300,'#c40025');if(f===380){state(()=>{g.globalCompositeOperation='lighter';g.globalAlpha=.64;g.filter='contrast(3)';texture()});alpha(.62,()=>base('#b20021'));dots(8)}}
 }
 if(n===10)sparks(70,6)
 if(n===11){
  alpha(.3,()=>base('#04040b'))
  let a=out(at(16.8,17.52))
  if(f<422)block(1000,130,1030,365,cream)
  else word('ZEYIN',1740-600*a,335,1440,384,cream)
  if(f<424)block(890,542,W,405,cream)
  else word('LULU',1890-632*a,749,1240,383,cream)
  if(t>=17.12)scar(1433,528,1.33,at(17.12,17.4))
 }
 if(n===12){
   if(f<440){block(0,0,687,H,cream);block(0,650,1920,432,cream);return}
   let x=351-339*at(17.6,18.44);alpha(.34,()=>base('#060810'))
   put(mark,x-209,530,207);lockup(x+78,534,354);bottomRail()
 }
}
function dots(step=9){
 state(()=>{g.fillStyle='#100e15a5';g.beginPath();for(let y=120;y<960;y+=step)for(let x=0;x<W;x+=step){
 let xx=x+((y/step)&1)*step*.5;g.rect(xx,y,step*.58,step*.58)}g.fill()})
}


function active(id){let e=E[id-1];return e.in_frame<=f&&f<e.out_frame}
function tx(id,x,y,w,h,col,stroke){
  const e=E[id-1]; if(!active(id))return
  word(e.text,x??19.2*e.anchor_center_pct[0],y??10.8*e.anchor_center_pct[1],w,h??10.8*e.cap_height_pct,col||e.fill,stroke)
}
function printNote(){
  let a=E.find(e=>f>=e.in_frame&&f<e.out_frame)
  if(!a)return
  state(()=>{
   const x=114,y=887
   g.shadowBlur=9;g.shadowColor='#080510';g.shadowOffsetY=2
   block(x-30,y-15,3,31,t<68?red:cream)
   small(a.text,x,y,31,cream,'left','normal','Arial')
  })
}
function kline(x,y,w,col='#e8e8ed77'){
 block(x,y,w,1,col);block(x,y-3,5,7,col);block(x+w-5,y-3,5,7,col)
}
function lyric(n){
 base(black)
 switch(n){
 case 19:
   texture();block(W*.572,519,1000,221,'#0e0e0f');block(0,745,390,243,'#0e0e0f')
   cross(1328,609,11);cross(334,826,11);break
 case 20:
   texture();sparks(38,.85)
   tx(1,657+533*(1-out((f-661)/5)),367,617,298);tx(2,1306,655,205,116)
   if(f>678)word('to the',955,1347-496*at(27.16,27.28),2070,498)
   break
 case 21:
   windowed(0,248,1195,584,-90*src,.92)
   clip(1256,255,704,577,()=>{texture(651,24,1980,979);state(()=>{g.globalCompositeOperation='multiply';block(1256,255,704,577,'#ff4752')})})
   block(0,248,1195,584,'#07080945')
   tx(3,243,291,285,90)
   clip(0,365,W,514,()=>tx(4,631,618+520*(1-out((f-686)/6)),1055,468))
   bottomRail('ZEYIN   ×   LULU',918);break
 case 22:
   texture();gs.clearRect(0,0,W,H);block(0,0,W,H,cream,gs);gs.globalCompositeOperation='destination-out'
   word('LIGHT',926,545,1680+450*(f-704),1020+181*(f-704),cream,0,gs)
   gs.globalCompositeOperation='source-over';g.drawImage(spare,0,0);break
 case 23:
   texture();alpha(.26,()=>base('#050314'));sparks(35,1.4);break
 case 24:case 25:{
   const p=out(at(29.16,29.86)),off=out(at(30.04,30.47))
   windowed(0,400-164*p,W,153+248*p,0,1);bottomRail('ZEYIN    /    LULU',607)
   tx(5,254,216,335,102)
   clip(0,645,W,H,()=>tx(6,1459,809+295*(1-out((f-740)/6)),820,276))
   if(n===25){
    let a=out((f-750)/4);block(W*(1-a),234,1050,401,cream)
    for(let j=0;j<3;j++)block(W*(1-a)+1030,234+158*j,W,85,cream)
    word('be',989+W*(1-a),438,131,81,black)
   }
   break}
 case 26:{
    let q=out((f-765)/8),L=1632-250*q
    windowed(0,157,L,443,150-370*src,.87);clip(0,598,L,29,()=>bottomRail('ZEYIN    /    LULU',610))
    for(let k=0;k<5;k++){let x=116+107*k,y=710+56*(k%3)
     small('let the',x,y,22,ice,'center','normal')
    }
    state(()=>{g.translate(2114-463*q,547);g.rotate(pi/2);tx(8,0,0,789,300)})
    break}
 case 27:
    texture();mini('MELODY',249,806,1.23);small('Z   /   L',1731,389,18,cream);sparks(30,2);break
 case 28:{
   let a=smooth(at(32.76,33.48))*195,off=at(33.56,33.72)*308
   windowed(529-a-off,182,499,689,-210,1);windowed(1000+a-off,182,499,689,305,.87)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)word('WE CAN RISE',934+i*1155-off,545+j*178,1129,157,'#bc1b3066',2.2)
   tx(9,663-off,554,332,86);let k=1+.18*at(32.92,33.48);tx(10,1157-off,552,550*k,219*k)
   meta(['ZEYIN × LULU','ORBIT'],false);break}
 case 29:{
   let q=out(at(33.72,33.98))
   windowed(0,130,156-52*q,822,150);windowed(W-280-240*(1-q),130,622,822,-144)
   tx(11,531,547,340,75)
   for(let j=0;j<3;j++)clip(0,396+j*103,W,104,()=>tx(12,1182+(j===1?1:-1)*120*(1-q),548,780,250))
   if(f<846)glitch(7,.74)
   meta(['M','E','L','O','D','Y'],false);meta(['SOUND','ORBIT','ZEYIN']);break}
 case 30:case 31:{
   let q=1+.12*at(34.64,36.08)
   block(0,129,1090,426,'#040407')
   word('ZEYIN',413,155,958*q,291*q,cream);word('LULU',1543,881,893*q,299*q,cream)
   state(()=>{g.globalCompositeOperation='screen';texture()})
   put(mark,62,632,140);mini('ORBIT',1202,589,.97)
   if(n===30){
    let k=out((f-865)/5),u=out(at(35.28,35.44))
    Array.from(E[11].text).forEach((ch,i)=>word(ch,[265,657,960,1263,1655][i],542+(i%2===0?-1:1)*(k*99+u*525),ch==='I'?116:315,388,red))
   }
   break}
 case 32:{
   let a=out(at(36.08,36.36)),h=at(36.6,36.76)*325
   windowed(0,139-h,472,260);windowed(963,129-h,994,295,260)
   windowed(36,731-h,879,330,-223)
   tx(13,351,554-h,487,106)
   clip(W-996*a,260-h,W,525,()=>tx(14,1450,541-h+202*(1-a),899,258))
   cross(959,662-h);break}
 case 33:{
   let a=out(at(36.72,36.96)),x=-W*smooth(at(37.8,38.04))
   windowed(x+28,310-a*157,882,305,169)
   tx(15,x+1130,244+117*(1-a),301,65)
   clip(x+154,467,1603*out((f-926)/9),490,()=>tx(16,x+1019,709,1504,397))
   small('ZEYIN   ×   LULU',1832,178,15,ice,'right');break}
 case 34:{
   for(let i=0;i<5;i++){
    let x=i*393+186,k=clamp((f-951-2*i)/2),off=at(39.08,39.32)*193
    clip(x-196+off,120,393*k-2*off,850,()=>{for(let j=-1;j<5;j++){
      let yy=j*218+(i%2?95:0)+136
      word("WE'VE",x-74,yy,178,56,cream)
      word('SUNG',x+10,yy+66,171,62,cream)
      word('BEFORE.',x+62,yy+132,229,60,cream)
      small('MELODY',x+99,yy+19,13,ice,'center')
    }})
   }
   break}
 case 35:{
   let k=1+at(39.32,40.32)*.07
   for(let i=-1;i<=1;i++){
     let c=i?'#ab232fbb':cream,v=i?2.05:0
     word('SUNG',671+i*1250,393,651*k,241*k,c,v)
     word('BEFORE.',1228+i*1250,681,904*k,238*k,c,v)
   }
   tx(18,253,193,191,42)
   meta(["ZEYIN","WE'VE","SUNG","BEFORE.","LULU"])
   break}
 case 36:{
   windowed(69,369,1782,346,117*(1-src),.95)
   if(f<1018){for(let i=0;i<7;i++)word('BEFORE.'[i],113+283*i,249+(i%2)*593+311*(1-src)*(R(i)-.5),158,384,cream)}
   let y=308-330*(1-out((f-1017)/4))-184*smooth(at(41.14,41.44))
   tx(21,963,y,1035,317)
   tx(22,794,544,105,82,cream)
   word('SING',962,840,1035,306,'#8e1b2d',1.8);break}
 case 37:{
   windowed(0,350,W,357,256*src);word('OUT,',960,165,1165,385,'#9f2330',2);word('OUT,',960,927,1165,385,'#9f2330',2)
   const k=f-1036,z=k<3?.78+.34*out(k/3):1+.12*(1-smooth((k-3)/3))
   tx(23,960,557,1080*z,544*z);break}
 case 38:
   texture();windowed(0,763,W,314,-61);put(bell,236,638,81);put(mark,407,634,138);mini('ORBIT',1618,643,1.18);break
 case 39:{
   let p=out(at(42.76,43.2)),move=132*smooth(at(43.5,44.12))
   windowed(0,306-108*p-move,W,279,135*src)
   tx(24,562,478-move,291,84)
   tx(25,1086,491-194*(1-out((f-1074)/5))-move,635,181)
   tx(26,1265,717-move,461,84)
   tx(27,332,780-375*at(43.72,44.12),112,97,cream)
   break}
 case 40:
   windowed(467,676,W-516,261,262*src)
   tx(27,288,274,104,88,cream)
   clip(405,172,1509,487,()=>tx(28,1167,427+539*(1-out((f-1102)/4)),1393,427))
   for(let j=0;j<5;j++)small('give way',68+j*78,827+(j%2)*67,17,ice,'center','normal')
   break
 case 41:
   for(let i=-1;i<3;i++){
     word('there',265+i*771,338,652,315,red)
     word('is',328+i*771,755,214,235,red)
     mini('MELODY',616+i*771,744,1.25)
   }
   break
 case 42:{
   windowed(79-380*src,183,607,715,121,.95)
   tx(30,1100+620*(1-out((f-1141)/5)),383,803,184)
   if(t>=46.2)word('POWER',1097,383,803,184,'#ad142d',2)
   tx(31,782,630,221,71)
   clip(979,419,912*out((f-1154)/4),426,()=>tx(32,1414,663,857,196))
   meta(['Z E Y I N','×','L U L U']);break}
 case 43:{
   tx(33,236,270,327,62)
   if(active(34))Array.from('NOTE').forEach((v,i)=>{
     let a=out((f-1170-i*2)/7),x=573+i*311,y=523-312*(1-a)+(i%2?47:-39)*(1-smooth(at(47.15,47.32)))-385*at(47.52,47.68)
     word(v,x,y,264,394)
   })
   tx(35,1788,624,52,184)
   cross(95,861);cross(1819,206);break}
 case 44:{
   let k=smooth((f-1192)/16)
   word('BREATHE.',960,535,2775,999,'#742033',2)
   gs.clearRect(0,0,W,H);word('BREATHE.',960,540,1520,451,red,0,gs)
   for(let i=0;i<1900;i+=4){
     let m=(i-958)/762,a=Math.cos(m*1.3),h=H*(.71+(.24+.13*k)*a),x=960+Math.sin(m*.945)*915
     let w=915*(Math.sin((m+4/762)*.945)-Math.sin(m*.945))
     if(w>0)g.drawImage(spare,i,0,4,H,x,540-h*.5+(1-k)*51*Math.sin(3*m),w+.41,h)
   }
   break}
 case 45:tx(37,960,544,99,535,cream);break
 case 46:{
    gs.clearRect(0,0,W,H);word('I AM',960,555-194*src,1385,721,cream,0,gs)
    gs.globalCompositeOperation='source-in'
    const gx=game.width,gy=game.height
    // Each side is a camera crop of the same frame. Fit the HUD just above the
    // moving cap line. Their seam stays in the word space after I.
    const top=555-194*src-721/2,dx=.301
    gs.save();gs.beginPath();gs.rect(0,0,504,H);gs.clip()
    gs.drawImage(game,gx*(.444+.009*src),gy*(.400-dx*top/H),gx*dx,gy*dx,0,0,W,H)
    gs.restore();gs.save();gs.beginPath();gs.rect(504,0,W-504,H);gs.clip()
    gs.drawImage(game,gx*(.465+.009*src),gy*(.363-dx*top/H),gx*dx,gy*dx,0,0,W,H)
    gs.restore()
    gs.globalCompositeOperation='source-over'
    g.drawImage(spare,0,0)
    if(t>=49.56){glow(170,857,2610,1490,'#ffbb74');alpha(.95,()=>base('#fff'))}
    break}
 }
}


function accent(){
 if(f<1341){printNote();return}
 if(active(40)){
    gs.clearRect(0,0,W,H)
    const z=1+.12*(f-1341)
    word('HEAR',960,540,1490,520,cream,0,gs)
    state(()=>{g.shadowBlur=14;g.shadowColor='#000';block(110,360,1700,350,'#06060980')})
    for(let i=280;i<800;i+=4){
      let w=W*(1.06-.00084*(i-540))*z
      g.drawImage(spare,0,i,W,4,960-w/2,540+(i-540)*z,w,4*z+.6)
    }
 }else if(active(41)){tx(41,598,544,1024,494)}
 else if(active(42)){
    let k=f===1354?.21:1
    tx(42,960+503*k,551,706*k,536*k)
    if(f===1352||f===1353){
     gs.drawImage(work,0,0)
     alpha(.65,()=>{for(let x=1011;x<1920;x+=6)if(R(x)>.22)g.drawImage(spare,x,433+R(x*9)*210,6,30,x,0,6,H)})
    }
    if(f===1354){glow(960,555,490,129,'#c52223');glitch(8,.27)}
 }
}
function fragments(){
 let p=(t-76.2)/1.63
 if(p<0||p>1)return
 state(()=>{g.globalCompositeOperation='lighter'
 for(let j=0;j<460;j++){
   let a=R(j)*pi*2,vel=(R(j+204)*1.96+.17),d=39+1260*vel* Math.pow(p,.77)
   let m=1+R(j*7)**5*5.8
   g.save();g.globalAlpha=(1-smooth((p-.5)*2))*(.26+.69*R(j*13));g.translate(948,535);g.rotate(a);g.translate(d,0)
   g.fillStyle=j%3?'#dfdfdf':'#e33a23';g.beginPath();g.moveTo(-m*1.5,0);g.lineTo(m*(1.1+vel),-m*.43);g.lineTo(m*1.8,m*.47);g.fill();g.restore()
 }})
}
function closeAct(n){
 if(n===67)return
 texture()
 if(n<=58){
   sparks(97,1.7)
   if(n===56){const u=at(68.24,68.6)
      if(u<1)state(()=>{g.translate(2112*u,540);g.rotate(-.63);glow(0,0,1390,155,'#fff3f2',.8*(1-u));glow(0,0,1812,24,'#ffedeb',.87*(1-u))})}
 }else if(n===59){
   sparks(132,1.2);glow(997,555,668,620,'#dd2608',.45*smooth(at(75.6,76.2)))
 }else if(n<=63){
   if(n<=61)fragments()
   if(n===60){glow(951,530,1021,649,'#ffe5cd',.9*(1-out(at(76.2,76.47))))}
   if(n===62&&f>=1965){let v=at(78.6,79.2);glow(960,540,247,247,'#ff2646',.39);put(bell,960,540,44+118*v)}
   if(n===63)sparks(27,3.2)
 }else if(n===64){
   if(f===2027){glow(960,540,1370,1530,'#fff2e4');g.fillStyle='#fff';g.beginPath();g.arc(960,540,536,0,pi*2);g.fill()}
   if(f===2028){base('#fff7ec');put(redMark,960,540,723)}
   if(f===2029){put(mark,960,540,506);gs.drawImage(work,0,0);for(let i=0;i<W;i+=5)if(R(i)>.23)g.drawImage(spare,i,333+R(i*4)*367,5,21,i,0,5,H)}
 }else{
   alpha(.11,()=>base('#10020d'));sparks(70,.56)
   state(()=>{g.shadowColor='#180109ee';g.shadowBlur=16;g.shadowOffsetY=7;put(mark,960,540,497+46*(1-out(at(81.2,81.36))))})
   if(n===66)alpha(smooth(at(84.44,86.04)),()=>base('#000'))
 }
 if(f<1965)printNote()
}
function draw(idx){
 f=idx;t=f/25;const shot=plan.shots.find(s=>s.frame<=f&&s.out_frame>f),n=+shot.id.slice(1)
 src=(f-shot.frame)/shot.frames
 if((f>=127&&f<282)||(f>=297&&f<461)||(f>=585&&f<951)||(f>=1008&&f<1123)||(f>=1142&&f<1168)||(f>=1706&&f<2151)){
    const raw=fs.readFileSync(path.join(tmp,String(f).padStart(4,'0')+'.rgba'))
    if(raw.byteLength!==W*H*4)throw Error('Missing plate '+f)
    pixels.data.set(raw);gw.putImageData(pixels,0,0)
 }
 g.save();initArt(g);initArt(gs);base('#000')
 if(n<=12)opening(n)
 else if(n<=18)metal(g,t,f,world)
 else if(n<=46)lyric(n)
 else if(n<=51){metal(g,t,f,world);accent()}
 else if(n<=55)poster(g,t,f)
 else closeAct(n)
 if(n>=3&&n<66&&!(n>=52&&n<=55)&&n!==51)alpha(.014,()=>g.drawImage(grain,-Math.floor(R(f)*370),-Math.floor(R(f*13)*235),2340,1350))
 let bars=n>=3&&n<52?130:n>=56&&n<=64?Math.round(130*clamp((f-1705)/5)):0
 if(bars){block(0,0,W,bars,'#000');block(0,H-bars,W,bars,'#000')}
 g.restore()
}
function preview(frames,name='test',w=416,cols=4){
 let h=w*9/16,grid=createCanvas(w*cols,h*Math.ceil(frames.length/cols)),ctx=grid.getContext('2d')
 ctx.imageSmoothingQuality='high'
 for(let [i,k] of frames.entries()){
    draw(k)
    let x=(i%cols)*w,y=Math.floor(i/cols)*h
    ctx.drawImage(work,x,y,w,h)
    ctx.fillStyle='#0008';ctx.fillRect(x,y,61,19)
    ctx.font='bold 13px Arial';ctx.fillStyle='white';ctx.fillText((k/25).toFixed(2),x+7,y+14)
    if(i%5===0)grid.data()
 }
 fs.writeFileSync(path.join(tmp,name+'.jpg'),grid.toBuffer('image/jpeg',94))
}
async function encode(pk){
 let p=plan.packs[pk-1],a=Math.round(p.start*25),b=a+p.cut_frames
 let dest=path.join(tmp,p.id+'.mp4'),part=path.join(tmp,p.id+'.part.mp4')
 if(fs.existsSync(dest)){console.log('Cached',p.id);return}
 if(!p || b!==Math.round(p.end*25))throw Error('Bad pack '+pk)
 await prepare(pk)
 const start=Date.now()
 let enc=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-video_size','1920x1080',
 '-framerate','25','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
 '-c:v','libx264','-crf','15','-preset','fast','-threads','4','-g','50','-bf','2','-colorspace','bt709',
 '-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','25000',part],{windowsHide:true,stdio:['pipe','inherit','inherit']})
 const done=once(enc,'close')
 try{
  for(let k=a;k<b;k++){
    draw(k)
    if(!enc.stdin.write(work.data()))await once(enc.stdin,'drain')
  }
 }finally{enc.stdin.end()}
 const [result]=await done;if(result)throw Error(p.id+' encode failed '+result)
 fs.renameSync(part,dest)
 console.log(p.id,'frames',a,b-1,'seconds',(Date.now()-start)/1000)
}
async function join(){
 const list=path.join(tmp,'concat.txt')
 fs.writeFileSync(list,plan.packs.map(p=>"file '"+p.id+".mp4'").join('\n')+'\n')
 const dest=path.resolve(__dirname,'..',process.env.PV_MASTER||'对抗路直播间_英文PV_v1.mp4'),file=dest+'.part.mp4'
 if(fs.existsSync(dest))throw Error('Master already exists: '+dest)
 const audio=process.env.PV_AAC_SOURCE||path.resolve(__dirname,'../混音.wav')
 const sound=process.env.PV_AAC_SOURCE?['-c:a','copy']:['-c:a','aac','-b:a','256k','-ar','48000']
 const proc=spawn(ff,['-hide_banner','-loglevel','warning','-y','-f','concat','-safe','0','-i',list,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy',...sound,'-t',(plan.frames/25).toFixed(2),'-movflags','+faststart','-metadata','title=ZEYIN × LULU | Melody',file],{windowsHide:true,stdio:'inherit'})
 if((await once(proc,'close'))[0]!==0)throw Error('Mux failed')
 fs.renameSync(file,dest);console.log(dest)
}
async function main(){
 fs.mkdirSync(tmp,{recursive:true})
 const args=process.argv.slice(2)
 if(args[0]==='sample'){
  await prepare(0)
  if(args[1])return preview(args.slice(1).map(Number),'check',560,3)
  const m=plan.shots.map(v=>Math.floor((v.frame+v.out_frame)/2))
  for(let i=0;i<m.length;i+=24)preview(m.slice(i,i+24),'test'+i)
 }else if(args[0]==='join')await join()
 else if(args[0]==='all'){
  const queue=plan.packs.map((v,i)=>i+1)
  const worker=async()=>{while(queue.length){
    let pk=queue.shift(),p=spawn(process.execPath,[__filename,pk],{stdio:'inherit',windowsHide:true})
    if((await once(p,'close'))[0]!==0)throw Error('Failed '+pk)
  }}
  await Promise.all([worker(),worker(),worker()]);await join()
 }else for(let pk of args)await encode(+pk)
}
main().catch(e=>{console.error(e);process.exitCode=1})

