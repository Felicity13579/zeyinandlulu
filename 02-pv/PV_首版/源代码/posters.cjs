'use strict'
module.exports=async function({canvas,root,plan}){
const path=require("node:path"),{createCanvas,loadImage,Path2D}=canvas
const W=1920,H=1080,TAU=Math.PI*2,PI=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),smooth=x=>cl(x)**2*(3-2*cl(x))
const skins=await Promise.all(plan.assets.posters.map(s=>loadImage(path.resolve(root,'PV_分镜方案',s))))
let seed=2511,rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const bake=(f,w=W,h=H)=>{let a=createCanvas(w,h);f(a.getContext('2d'));return a}
const grad=(c,x,y,X,Y,...s)=>{let g=c.createLinearGradient(x,y,X,Y);s.forEach((a,i)=>g.addColorStop(i/(s.length-1),a));return g}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
const pathfill=(c,d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))}
const stroke=(c,d,col,w=1)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(d))}
const ring=(c,x,y,a,b,rot,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);c.stroke()}
const disc=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function wash(c,x,y,a,b,c1,c2){c.save();c.translate(x,y);c.scale(a,b);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c1);g.addColorStop(1,c2||c1.slice(0,7)+'00');rect(c,-1,-1,2,2,g);c.restore()}
function flare(c,x,y,s,col,rx=.73){c.save();c.translate(x,y);c.scale(s*rx,s);pathfill(c,'M0 -1 Q.055 -.06 1 0 Q.06 .055 0 1 Q-.06 .055 -1 0 Q-.055 -.06 0 -1Z',col);c.restore()}
function sheet(c,dark=false){
  let dots=c.getImageData(0,0,W,H),v=dots.data
  for(let i=0;i<v.length;i+=4){let j=(rand()+rand()-1)*(dark?11:16);v[i]+=j;v[i+1]+=j;v[i+2]+=j}
  c.putImageData(dots,0,0)
}
function studio(c){
  rect(c,0,0,W,H,grad(c,500,200,1750,1100,'#100f15','#37323a','#1d1920','#121216'))
  wash(c,1270,398,602,706,'#c1975ea7')
  for(let i=0;i<7;i++){
    let x=550+i*223;c.save();c.transform(1,0,-.15,1,x,0)
    rect(c,0,0,220,H,grad(c,0,0,220,0,'#180d1909','#5c484240','#ffcf8531'))
    rect(c,218,0,2,H,'#dabc79a1');c.restore()
  }
  rect(c,0,850,W,230,grad(c,0,850,0,1080,'#161215','#4b4045','#15141c'))
  wash(c,1290,950,663,146,'#f6dbb4a0')
  // Gallery of tilted brass-edged black flags and a rectangular softbox
  c.save();c.translate(754,51);c.transform(1,-.045,-.145,1,0,0)
  rect(c,-15,-10,1010,839,'#0d0d14');rect(c,-6,-4,997,826,'#dfbf88')
  rect(c,1,3,982,812,grad(c,280,0,620,837,'#ffefc6','#f2ddbc','#ae886f','#f8d9b1'))
  wash(c,289,223,758,700,'#fffceaff')
  for(let i=0;i<42;i++){rect(c,0,i*19.8,982,1,'#75522f2d')}
  for(let i=0;i<4;i++)rect(c,8+256*i,3,4,812,'#77533250')
  c.restore()
  pathfill(c,'M535 0H815 L578 1009 L432 965Z',grad(c,460,0,765,0,'#08080e','#1f1c23','#07070d'))
  stroke(c,'M814 0L576 1010','#b89258',3)
  pathfill(c,'M1712 0H1920V1080H1730 L1655 905Z','#0f1014')
  stroke(c,'M1714 0L1657 905L1729 1080','#b58d61',3)
  for(let i=0;i<9;i++)stroke(c,`M${1210+(i-4)*94} 850L${1210+(i-4)*328} 1080`,'#e9ba7c38',1.8)
  wash(c,364,486,466,677,'#261b26ca')
  for(let i=0;i<175;i++){let x=rand()*W,y=rand()*H;if(x>600||y<730)disc(c,x,y,rand()**3*2.3,'#eedabc86')}
  sheet(c,true)
}
function leafy(c,x,y,n,l,a,pal){
  c.save();c.translate(x,y);c.rotate(a);let side=rand()>.5?1:-1
  stroke(c,`M0 0Q${side*l*.19} ${-l*.4} 0 ${-l}`,pal[0],1+l*.005)
  for(let i=0;i<n;i++){
    let v=(i+.4)/n,sign=i%2===0?1:-1
    c.save();c.translate(.38*l*v*(1-v)*side,-v*l)
    c.rotate(sign*(.55+rand()*.68));let s=(.55+rand()*.48)*l/n*3.2;c.scale(s,s)
    pathfill(c,'M0 0Q-.335 -.46 0 -1Q.37 -.42 0 0Z',grad(c,-.12,-.3,.18,-.3,pal[1],pal[2]))
    stroke(c,'M0 0Q.05 -.3 0 -.92',pal[0],.008);c.restore()
  }
  c.restore()
}
function flower(c,x,y,r,rose=false){
  c.save();c.translate(x,y);c.rotate(rand()*TAU);c.scale(r/100,r/100)
  for(let j=0;j<3;j++){
    const n=7-j;c.rotate(.35);c.scale(.78,.78)
    for(let i=0;i<n;i++){
      c.rotate(TAU/n)
      let p='M0 0 C-28 -20 -79 -109 -27 -114 Q-10 -122 4 -110 C15 -130 65 -119 53 -75 Q41 -20 0 0Z'
      pathfill(c,p,grad(c,0,0,0,-115,rose?'#b84066':'#bb9e5d',rose?'#ed8da1':'#f8dfbb',rose?'#ffe4e7':'#fffef2'))
      stroke(c,p,'#fff8e5ad',1.8)
      for(let d=-2;d<=2;d++)stroke(c,`M0 0Q${d*7} -41 ${d*15} -88`,'#fff8ea77',.7)
    }
  }
  for(let i=0;i<28;i++){c.rotate(.224);let y=-16-13*rand();stroke(c,`M0 0L0 ${y}`,'#e6a452',1.8);disc(c,0,y,3,'#fbd676')}
  c.restore()
}
const mint=['#a58a45','#287f77','#83bea4'],pink=['#bd9a7e','#5d8192','#afbccb']
function border(c,isRose){
  const pal=isRose?pink:mint
  for(let i=0;i<18;i++){
    const x=745+rand()*1126,y=i%2===0?-15:1100
    leafy(c,x,y,7+Math.floor(rand()*4),110+rand()*300,i%2===0?PI+.5-rand():rand()-.5,pal)
  }
  for(let i=0;i<23;i++){let x=1870+rand()*110,y=rand()*1080;leafy(c,x,y,10,150+rand()*330,-PI*.5+rand()-.5,pal)}
  for(const [x,y,s] of [[1850,87,97],[1907,172,76],[1888,344,111],[1797,1022,133],[1640,1054,80],[923,7,90],[831,1060,109],[943,1124,168],[708,967,53],[1814,870,46]])flower(c,x,y,s,isRose)
}
function paper(c,rose){
  const tint=rose?'#c48e88':'#bb974b'
  rect(c,0,0,W,H,grad(c,122,0,1832,1015,'#fffdf7',rose?'#ffefe8':'#fff7e7',rose?'#bacfe4':'#bbe4d0'))
  if(rose){
    rect(c,703,0,1217,H,grad(c,700,100,1900,970,'#aac7d7','#ffedef','#cadde6'))
    for(let i=0;i<5;i++)rect(c,708+52*i,0,22,H,'#faf3e4a0')
    c.save();c.translate(1264,476)
    const arch='M-502 625V29 A502 502 0 0 1 502 29V625Z'
    pathfill(c,arch,grad(c,-475,-120,335,446,'#be607d','#edb6b4','#fdf4e7','#acd1e2'))
    stroke(c,arch,'#fffcf6',28);stroke(c,arch,tint,3)
    c.clip(new Path2D(arch))
    for(let i=0;i<11;i++){
      let a=i*PI/10
      stroke(c,`M0 38 L${Math.cos(a)*528} ${38-Math.sin(a)*528}`,'#fff1db',9)
    }
    for(let x=-336;x<=336;x+=168){rect(c,x-6,40,14,625,'#fff8e7');rect(c,x-6,40,2,625,tint)}
    rect(c,-520,37,1040,19,'#fff8e7')
    ring(c,0,38,309,309,0,'#fffae5',10)
    ring(c,0,38,324,324,0,'#e3b19a',3)
    c.restore()
    wash(c,1660,144,580,580,'#fff6e9ce')
  }else{
    c.save();c.translate(1330,582);c.rotate(-.12)
    disc(c,0,0,724,'#d7ebda')
    disc(c,0,0,675,grad(c,-540,-390,490,480,'#7bab9b','#e0ebc7','#9ec8b2','#609488'))
    for(let r of [660,675,692,712])ring(c,0,0,r,r,0,tint,r===675?6:2)
    const fan=new Path2D('M-635 254Q-472 -675 320 -670Q623 -613 715 -179L81 557Z')
    c.fillStyle=grad(c,-500,-300,192,506,'#2c796d','#76bbb0','#daf0c9');c.fill(fan)
    c.strokeStyle='#fcdf9d';c.lineWidth=6;c.stroke(fan);c.clip(fan)
    c.translate(81,557)
    for(let i=-18;i<19;i++){c.save();c.rotate(i*.067);pathfill(c,'M0 0L0 -1310L88 -1310Z',i%2?'#f6e2b21e':'#1446360e');rect(c,0,-1320,2.6,1320,'#f5e0bdab');c.restore()}
    for(let r of [719,735,900,996,1004])ring(c,0,0,r,r,0,'#ffefd3b5',3)
    for(let y=-1080;y<180;y+=48)for(let x=-700;x<=620;x+=124)for(let r=40;r<65;r+=8){
      c.beginPath();c.arc(x+(y%96?62:0),y,r,PI,TAU);c.strokeStyle='#f5f4dd49';c.lineWidth=1.3;c.stroke()
    }
    c.restore()
  }
  border(c,rose)
  wash(c,1183,708,350,550,'#fffcf08a')
  const edge=rose?687:695
  let d='M-10 -5 L'+edge+' -5'
  for(let i=0;i<560;i++)d+=`L${edge+Math.sin(i*.033)*19+Math.sin(i*.06)*4+rand()**2*11} ${i*2}`
  d+='L-10 1110Z'
  pathfill(c,d,grad(c,0,0,697,H,rose?'#ffefef':'#eff8e8','#fffdf7','#fff8ed'))
  stroke(c,d,'#ffffff',6)
  c.save();c.globalAlpha=.35
  for(let i=0;i<13;i++)leafy(c,55+rand()*715,-49,9,100+rand()*273,PI-.8+rand()*.78,rose?pink:mint)
  c.restore()
  wash(c,271,200,455,311,'#fffef3b9')
  for(let i=0;i<7;i++)leafy(c,16+rand()*370,1110,6,91+rand()*123,rand()-.85,rose?pink:mint)
  flower(c,11,1004,81,rose);flower(c,87,1087,99,rose);flower(c,193,1080,63,rose)
  flower(c,661,43,97,rose);flower(c,722,146,74,rose)
  for(let i=0;i<260;i++){let x=rand()*W,y=rand()*H;if(x>700||y<220||y>924)disc(c,x,y,rand()**4*4+.5,tint+'99')}
  sheet(c)
}

const backs=[bake(studio),bake(c=>paper(c,true)),bake(c=>paper(c,false))]
function typography(c,idx){
  const ink=['#fff7df','#932749','#134e4c','#154852'][idx],gold=idx===0?'#d8b477':idx===1?'#bd7b65':'#a78a40'
  function word(text,x,y,w,h,col,style=''){
    c.save();c.fillStyle=col;c.font=`${style} 220px "Bodoni MT","Times New Roman"`.trim()
    const m=c.measureText(text),H0=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
    c.translate(x,y);c.scale(w/m.width,h/H0);c.fillText(text,0,m.actualBoundingBoxAscent);c.restore()
  }
  function tracked(text,x,y,px,tracking,col){
    c.font=`600 ${px}px "Gill Sans MT","Arial"`;c.fillStyle=col
    let a=Array.from(text),width=a.reduce((v,ch)=>v+c.measureText(ch).width,0)+(a.length-1)*tracking
    x-=width/2;for(let ch of a){c.fillText(ch,x,y);x+=c.measureText(ch).width+tracking}
  }
  if(!idx){
    c.save();c.translate(99,654);c.rotate(-PI/2)
    word("ORBIT",0,0,571,233,grad(c,0,0,514,230,'#f6d492','#fffefa','#e9c788','#ffffe7'))
    c.restore()
    const orb=grad(c,400,150,673,578,'#aa7c41','#ffdf8b','#fff7ea','#a87c49')
    ring(c,481,347,239,118,-1.083,orb,2)
    ring(c,481,347,242,91,-1.193,orb,1.3)
    ring(c,481,347,192,192,0,'#d5b36f65',1.1)
    wash(c,477,351,140,157,'#aa7d524e')
    flare(c,481,347,135,orb,.43)
    flare(c,544,209,17,ink)
    disc(c,400,487,9,gold)
    ring(c,400,487,15,15,0,gold,1)
    for(let i=0;i<84;i++){let a=i*TAU/84;disc(c,481+Math.cos(a)*192,347+Math.sin(a)*192,i%7?1:3,gold)}
  }else if(idx===1){
    word('ROSE',77,268,545,174,ink)
    word('LASH',101,452,546,173,ink,'italic')
    stroke(c,'M65 602C-20 725 161 696 331 591M554 396C695 282 696 448 515 504',gold,2)
    flare(c,106,650,31,gold);flare(c,630,343,29,gold)
  }else{
    ring(c,363,438,218,181,-.35,'#b7984565',1.4)
    ring(c,363,438,229,188,-.35,'#b7984550',1.4)
    for(let i=0;i<12;i++){c.save();c.translate(361,342);c.rotate(TAU*i/12);stroke(c,'M0 0Q-33 -35 0 -104Q33 -35 0 0',gold,1.5);c.restore()}
    wash(c,358,456,350,154,'#fffdf7ff')
    word(idx===2?'BLOOM':'HALO',55,380,602,160,ink)
    flare(c,360,603,45,gold);flare(c,420,586,14,gold)
  }
  const group=364
  tracked('ZEYIN',group-60,733,32,12,ink)
  stroke(c,`M${group+58} 698l-18 44`,gold,2)
  tracked('0'+(idx+1),group+105,733,33,5,ink)
  rect(c,81,720,82,1.6,gold);rect(c,552,720,88,1.6,gold)
  flare(c,79,721,11,gold);flare(c,641,721,11,gold)
}
const titles=skins.map((_,i)=>bake(c=>typography(c,i),715,780))
function petal(c,x,y,r,a,rose){
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  pathfill(c,'M0 -.6C.35 -1 1 -.81 1 0C.9 .58 .1 .71 -.83 .46Q-.91 .19 -.93 -.24Q-.9 -.91 0 -.6Z',grad(c,-.24,-.75,.1,.7,rose?'#ffeada':'#ffdba8','#fffdf6',rose?'#f18a9e':'#e9c891'))
  if(r>100){for(let k=-5;k<7;k++)stroke(c,`M-.98 .36Q-.12 ${.12+k*.065} 1 ${-.15+k*.109}`,'#cc9b6f28',.0028)}else stroke(c,'M-.79 .4Q-.12 .25 .79 -.38','#ba74674a',.022)
  c.restore()
}
const bits=Array.from({length:22},(_,i)=>[i%3?rand()*1240+663:rand()*1910,rand()*1180-80,rand()**2*38+6,rand()*TAU])
const shadow=skins.map((v,i)=>bake(c=>{c.shadowColor=i?'#432a49a1':'#100d17cb';c.shadowBlur=29;c.shadowOffsetY=18;c.shadowOffsetX=9;c.drawImage(v,55,54)},1364,1364))
function portrait(c,i,p,t){
  const [mx,my,h]=[[625,626,1208],[605,656,1153],[619,633,1153],[685,638,1178]][i]
  const x=i===0?1248:1277,scale=(i===0?957:935)*(1+(i===0?.04:.05)*p)/h
  wash(c,x+19,1016,476,53,'#2e132f5f')
  c.save();c.translate(x,539);c.scale(scale,scale)
  c.drawImage(shadow[i],-mx-55,-my-54);c.restore()
  if(i===0){
    const xx=x+(194-mx)*scale,yy=539+(575-my)*scale,r=21+Math.sin(t*4)*5
    wash(c,xx,yy,88,88,'#55dfffa5')
    flare(c,xx,yy,r,'#e6fcff')
  }
}
function sweep(c,p,col){
  c.save();c.translate(W*(p*1.6-.45),0);c.rotate(.39)
  rect(c,-285,-1200,552,2980,col)
  for(let j=0;j<10;j++){let w=20-1.85*j;rect(c,274+j*27,-1200,w,2980,col);rect(c,-310-j*26,-1200,w,2980,col)}
  c.restore()
}
const cues=plan.type_events.filter(e=>e.start>=55.16&&e.start<68.24)
function pageNote(c,t){
  const l=cues.find(e=>t>=e.start&&t<e.end)
  if(!l)return
  const str=l.text,parts=str.length>=41?str.split(/(?<=,) /):[str]
  c.fillStyle=l.fill;c.textAlign='center';c.font='italic 39px "Garamond","Times New Roman"'
  parts.forEach((s,j)=>c.fillText(s,365,853+41*(j-(parts.length-1)/2),608))
  c.textAlign='left'
}
function poster(c,t,frame){
  const i=t<58.48?0:t<63.2?1:t<65.72?2:3
  const start=[55.16,58.48,63.2,63.2][i],u=cl((t-start)/[3.32,4.72,5.04,5.04][i]),p=u*.74+smooth(u)*.26
  c.save()
  if(i===1)rect(c,0,0,W,H,'#fffaf3')
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.save()
  if(i===1&&t>=63.12)c.translate(-140*smooth((t-63.12)/.08),0)
  if(i===1&&t<58.65)c.filter='blur('+Math.max(.25,5*(58.65-t)/.17)+'px)'
  c.save()
  c.translate(1250,540);c.scale(1+p*.011,1+p*.011);c.translate(-1250,-540);c.drawImage(backs[Math.min(i,2)],0,0)
  c.restore()
  portrait(c,i,p,t)
  if(i===0){
    c.save();c.translate(35-58*p,0)
    pathfill(c,'M1870 0L1785 1080H2030V0Z',grad(c,1774,520,1887,536,'#272329','#08090d','#121016'))
    stroke(c,'M1870 0L1785 1080','#725339',5)
    rect(c,1842,243,33,73,'#0a090c');rect(c,1834,282,53,4,'#756450')
    c.restore()
    wash(c,1552+150*p,124,312,247,'#ffcc7733')
    for(let j=0;j<12;j++)flare(c,621+Math.cos(j*1.42)*86,145+j*62,7*(1+.77*Math.sin(t*2.5+j)),'#fff1c9')
  }else{
    for(let j=0;j<bits.length;j++){
      let [x,y,r,a]=bits[j];x+=-29*u+12*Math.sin(a+u*3);y+=35*u
      if((x<725&&y>200&&y<945)||(x>970&&x<1570&&y<730))continue
      petal(c,x,y,r,a+u*1.79,i===1)
    }
    wash(c,1830-340*u,10,450,368,'#ffffe95b')
    for(let j=0;j<17;j++)flare(c,1290+Math.cos(j*1.13)*530,81+j*57,14*(1+.82*Math.sin(t*3+j*1.7)),'#fffde3')
  }
  c.drawImage(titles[i],0,0);c.restore()
  if(t<55.5){c.globalAlpha=1-smooth((t-55.16)/.32);rect(c,0,0,W,H,'#fffdf8');c.globalAlpha=1}
  if(t>=58.26&&t<58.7){const q=(t-58.26)/.44;sweep(c,q,'#fffdf7');c.globalAlpha=.97*(1-smooth(Math.abs(t-58.48)/.19));rect(c,0,0,W,H,'#ffffff');c.globalAlpha=1}
  if(t>63.08&&t<63.48){
    c.globalAlpha=t<63.2?smooth((t-63.08)/.10):1-smooth((t-63.2)/.28)
    rect(c,0,0,W,H,'#fffefa');c.globalAlpha=1
  }
  if(frame>=1641&&frame<=1645){
    const q=(frame-1641)/4
    petal(c,960+(q-.5)*6300,519-(q-.5)*1970,2010,.12,false)
  }
  c.save()
  if(i===0&&t<55.5){c.shadowColor='#241c34';c.shadowBlur=6;c.shadowOffsetY=1}
  pageNote(c,t);c.restore()
  if(frame>=1701){
    const q=(frame-1701)/4;c.save();c.translate(3300*q-880,0)
    pathfill(c,'M-4000 -10 H0Q820 225 210 1110H-4000Z','#ed1432')
    stroke(c,'M137 -10Q875 220 278 1110','#cc0f28',54)
    stroke(c,'M167 -10Q928 221 308 1110','#ed1432',6);c.restore()
  }
  c.restore()
}
return poster
}
