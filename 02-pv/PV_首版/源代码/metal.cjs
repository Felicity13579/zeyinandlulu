'use strict';
// Inverse projection of shallow-relief skill plates. RGB height and alpha bevels
// have been lit into the two metal texture sets. Dynamic glints follow each plate.
const path = require('node:path');
let sharp;
try{sharp=require('sharp')}catch{sharp=require(path.resolve(process.execPath, '../../node_modules/sharp'))}
const sat=x=>x<0?0:x>1?1:x;
const ease=x=>{x=sat(x);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;
const TAU=2*Math.PI;
const hash=n=>{n=Math.imul(n^21873193,154029357);n=Math.imul(n^(n>>>17),18920245);return (n>>>0)/4294967296};
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i));
module.exports=async function({canvas,root,plan}){
 const {createCanvas}=canvas;
 const {skill_orbit:orbit,skill_hexes:hex}=plan.layout;
 const names=orbit.inner.ids;
 const tex={},bw={};
 // Keep the original icon relief, trim the backing to a point-up hexagon and
 // light its six chamfers. Do this before downsampling so the rim stays closed.
 function edge(data,n){
   const c=Math.sqrt(.75);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=(i+.5)/n-.5,y=(j+.5)/n-.5,k=4*(j*n+i),u=Math.abs(x),v=Math.abs(y);
     const side=u>.5*u+c*v,rad=Math.max(u,.5*u+c*v),d=.417-rad;
     if(d<0){data[k+3]=0;continue}
     const norm=(side?.44*Math.sign(x):.22*Math.sign(x)-.86*Math.sign(y));
     let shine=.56+.43*norm+.17*Math.sin((x+.66*y)*16);
     let keep=sat((d-.05)*60);
     if(keep===1)continue;
     let r=48,g=7,b=26;
     if(d<.007||d>.036&&d<.039){r=116+141*shine;g=38+169*shine;b=77+140*shine}
     else if(d<.024){r=42+126*shine;g=7+35*shine;b=27+55*shine}
     else if(d<.032){r=18;g=3;b=13}
     else if(d>.044&&d<.047){r=136;g=25;b=49}
     data[k]=sat(lerp(r,data[k],keep)/255)*255;
     data[k+1]=sat(lerp(g,data[k+1],keep)/255)*255;
     data[k+2]=sat(lerp(b,data[k+2],keep)/255)*255;data[k+3]=255;
   }
 }
 async function load(id,p){
   const src=path.join(__dirname,'metalAssets',p+id+'.png');
   const stack=[];
   const raw=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   if(p==='h_')edge(raw.data,raw.info.width)
   for(const size of [0,256,84,28]){
    let proc=sharp(raw.data,{raw:{width:raw.info.width,height:raw.info.height,channels:4}});
    if(size)proc=proc.resize(size).blur(.82);
    const {data,info}=await proc.ensureAlpha().raw().toBuffer({resolveWithObject:true});
    stack.push({data,n:info.width});
   }
   tex[p+id]=stack;
 }
 const W=1600,H=720,scale=W/1920;
 const plane=createCanvas(W,H),pc=plane.getContext('2d'),im=pc.createImageData(W,H),buf=im.data;
 const background=createCanvas(660,380),bg=background.getContext('2d');
 for(let p=0;p<7;p++){
    const n=5<<p,c=createCanvas(n,n),g=c.getContext('2d'),data=g.createImageData(n,n);
    for(let i=0;i<n*n;i++){
     data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=hash(i+1849*p)*255;
     data.data[i*4+3]=255;
    }
    g.putImageData(data,0,0);
    bg.globalAlpha=p===0?1:.45/(p**.86);
    bg.drawImage(c,0,0,660,380);
 }
 const mist=bg.getImageData(0,0,660,380);
 for(let i=0;i<660*380;i++){
   const p=mist.data[i*4];
   mist.data[i*4]=mist.data[i*4+1]=mist.data[i*4+2]=Math.max(0,(p-75)*1.7)
 }
 bg.putImageData(mist,0,0);
 for(const id of names)await load(id,'s_');
 for(const id of new Set(hex.tiles.map(q=>q[0])))await load(id,'h_');
 for(const id of [...names,...orbit.outer.ids]){
    const data=await sharp(path.join(root,'PV_分镜方案','技能图标',id+'.png')).resize(220).ensureAlpha().raw().toBuffer();
    const c=createCanvas(220,220),g=c.getContext('2d'),pic=g.createImageData(220,220);
    for(let i=0;i<data.length;i+=4){
      const lum=.23*data[i]+.56*data[i+1]+.21*data[i+2];
      let k=lum<95?6:lum<212?30:230;
      pic.data[i]=k;pic.data[i+1]=k+2;pic.data[i+2]=k+13;pic.data[i+3]=data[i+3]<95?0:data[i+3];
    }
    g.putImageData(pic,0,0);bw[id]=c;
 }
 const plate=(key,cx,cy,D,yaw,pitch,roll,defocus,focusShift,sweep,light=1,thick=.055)=>{
   const texture=tex[key];
   cx=cx*scale;cy=(cy-108)*scale;D*=scale;
   const cr=Math.cos(roll),sr=Math.sin(roll),sy=Math.sin(yaw),cy0=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
   // Normalized plate coordinates, roll/pitch/yaw under a perspective lens.
   const a=D*(cr*cy0-sr*sy*sp),b=-D*sr*cp,c=D*(sr*cy0+cr*sy*sp),d=D*cr*cp;
   const p=sy*cp*Math.min(.49,D/2000),q=-sp*Math.min(.56,D/1970);
   const det=a*d-b*c,ua=d/det,ub=-b/det,va=-c/det,vb=a/det;
   const dx=-(cr*sy+sr*sp*cy0)*D*thick,dy=(cr*sp*cy0-sr*sy)*D*thick;
   let x0=W,x1=0,y0=H,y1=0;
   for(let u of [-.5,.5])for(let v of [-.5,.5]){
     let w=1/(1+p*u+q*v),xx=cx+(a*u+b*v)*w,yy=cy+(c*u+d*v)*w;
     x0=Math.min(xx,xx+dx,x0);x1=Math.max(xx,xx+dx,x1);y0=Math.min(yy,yy+dy,y0);y1=Math.max(yy,yy+dy,y1);
   }
   x0=Math.max(0,Math.floor(x0));x1=Math.min(W,Math.ceil(x1));y0=Math.max(0,Math.floor(y0));y1=Math.min(H,Math.ceil(y1));
   if(x1<=x0||y1<=y0)return;
   let mid=texture[D<163?2:D<490?1:0], soft=texture[D>1150?1:D>514?2:3];
   if(mid===soft)soft=texture[3];
   const B=mid.data,n=mid.n,S=soft.data,r=soft.n;
   const isHex=key.startsWith('h');
   const baseX=x0-cx;
   for(let y=y0;y<y1;y++){
    let u0=baseX*ua+(y-cy)*ub,v0=baseX*va+(y-cy)*vb,off=(y*W+x0)*4;
    for(let x=x0;x<x1;x++,u0+=ua,v0+=va,off+=4){
      let w=1/(1-p*u0-q*v0),u=u0*w+.5,v=v0*w+.5;
      let ok=u>=0&&v>=0&&u<1&&v<1;
      let index=ok?((v*n|0)*n+(u*n|0))*4:0;
      if(!ok||B[index+3]<(isHex?127:1)){
        let t=u0-dx*ua-dy*ub,h=v0-dx*va-dy*vb;
        w=1/(1-p*t-q*h);u=t*w+.5;v=h*w+.5;
        if(u<0||u>=1||v<0||v>=1||B[((v*n|0)*n+(u*n|0))*4+3]<(isHex?127:1))continue;
        const rad=isHex?(.417-Math.max(Math.abs(u-.5),.5*Math.abs(u-.5)+.866*Math.abs(v-.5))):(.49-Math.max(Math.abs(u-.5),Math.abs(v-.5)));
        let red=rad>0&&rad<thick*.34?84:17;
        buf[off]=red;buf[off+1]=red*.13;buf[off+2]=red*.38;buf[off+3]=255;
        continue;
      }
      const blur=sat((Math.abs(defocus+(v-.5)*focusShift)-.045)*2.8);
      const x2=u*(r-1),y2=v*(r-1),xx=x2|0,yy=y2|0,ki=(xx+yy*r)*4;
      let R=B[index],G=B[index+1],B0=B[index+2];
      if(blur>.005){
        const xx0=x2-xx,yy0=y2-yy,k0=(1-xx0)*(1-yy0),k1=xx0*(1-yy0),k2=(1-xx0)*yy0,k3=xx0*yy0,j=ki+r*4;
        R+=(S[ki]*k0+S[ki+4]*k1+S[j]*k2+S[j+4]*k3-R)*blur;
        G+=(S[ki+1]*k0+S[ki+5]*k1+S[j+1]*k2+S[j+5]*k3-G)*blur;
        B0+=(S[ki+2]*k0+S[ki+6]*k1+S[j+2]*k2+S[j+6]*k3-B0)*blur;
      }
      const k=u+.55*v-sweep,gloss=(1.47/(1+84*k*k)+.74/(1+960*k*k))*(1-blur*.71);
      const mult=light*(.98+gloss)*(.97-blur*.21);
      const spot=B0*G*.0026*gloss;
      buf[off]=R*mult+spot;buf[off+1]=G*mult+spot;buf[off+2]=B0*mult+spot;buf[off+3]=255;
    }
   }
 };
 function glow(g,x,y,w,h,color,intensity=1){
  g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='lighter';g.globalAlpha=sat(intensity);
  let gradient=g.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore()
 }
 function backgroundPass(g,t,red){
  g.fillStyle=red?'#11040c':'#04050d';g.fillRect(0,0,1920,1080);
  if(red) {
   glow(g,454,994,1637,721,'#861029');
   glow(g,1615,245,693,519,'#4f0611',.62);
  } else glow(g,865,236,1340,857,'#223039');
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=.1;
  g.drawImage(background,-302+Math.sin(.46*t)*198,-203,2550,1491);g.restore();
 }
 function scatter(g,t,warp){
  g.save();
  for(let i=0;i<(warp?420:61);i++){
    const z=1-((hash(i+2)+t*(warp?.89:.23))%1),a=hash(i*3+21)*TAU,r=(warp?245:29)+162*hash(i+25)/(.07+z);
    const x=960+Math.cos(a)*r,y=540+Math.sin(a)*r*.66;
    if(x<0||x>1920||y<108||y>970)continue;
    g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=(warp?.17:.07)+hash(i*3+8)*(warp?.57:.29);
    const w=(warp?5:1.3)/(.07+z);
    g.fillStyle=i%4===0?'#ff003b':'#fff3ee';
    g.beginPath();g.moveTo(-w,0);g.lineTo(w*2,-w*.7);g.lineTo(w*4,w*.42);g.lineTo(1.5*w,w*.66);g.closePath();g.fill();g.restore();
  }
  g.restore();
 }
 function orbitPass(g,t){
  let z=1;
  for(let i=1;i<orbit.scale_keys.length;i++){
   const [ta,sa]=orbit.scale_keys[i-1],[tb,sb]=orbit.scale_keys[i];
   if(t<tb){z=lerp(sa,sb,sat((t-ta)/(tb-ta)));break}
  }
  scatter(g,t,true);
  for(const q of [orbit.inner,orbit.outer]){
    if(q===orbit.outer&&t<23.56)continue;
    const n=q.ids.length;
    for(let j=0;j<n;j++){
     const a=TAU*j/n;
     let x=960+1920*q.radius[0]*z*Math.sin(a),y=540-1080*q.radius[1]*z*Math.cos(a);
     let h=10.8*orbit.tile_height_pct*z;
     g.save();g.translate(x,y);
     g.fillStyle='#fff';g.fillRect(-h/2,-h/2,h,h);
     g.drawImage(bw[q.ids[j]],-h*.46,-h*.46,h*.92,h*.92);
     g.restore()
    }
  }
 }
 function rowGrid(t,tilt){
  const r=tilt?sat((t-21.8)/1.6):sat(t-20.8);
  const sz=tilt?lerp(812,495,ease(r)):lerp(829,249,r*r*(2-r));
  const pitch=tilt?lerp(1.04,.772,r):lerp(.08,.29,r),yaw=tilt?-.12:.17-r*.16,roll=tilt?.043:-.08+.095*r;
  const cx=tilt?954-68*r:854+100*r,cy=tilt?685+68*r:540;
  const spread=tilt?1.027:1.044+1.22*(1-ease(r*1.9));
  const dist=tilt?2460:3640;
  for(let j=-4;j<=3;j++)for(let i=-6;i<=6;i++){
    const u=i*spread,v=j*spread,depth=1-(Math.sin(pitch)*v-.036*u)*sz/dist;
    if(depth<.31)continue;
    const x=cx+(u*Math.cos(roll)-Math.cos(pitch)*v*Math.sin(roll))*sz/depth;
    const y=cy+(u*Math.sin(roll)+Math.cos(pitch)*v*Math.cos(roll))*sz/depth;
    const size=sz/depth;
    if(x<-size||x>1920+size||y<-size*.85||y>1080+size*.85)continue;
    let id=names[((i+3*j+4)%8+8)%8];
    if(i===0&&j===0)id=tilt?'burn':'season';
    if(i===0&&j===-1)id=tilt?'season':'armor';
    if(i===-1&&j===-1)id='chorus';
    if(i===1&&j===0)id='frost';
    const def=tilt?.34*(j+ease(r*1.15)):.157*Math.hypot(i,j);
    plate('s_'+id,x,y,size,yaw,pitch,roll,def,tilt?.33:.17,(r*2.4-.29)-i*.48+j*.22,i===0?1.06:.81,.052)
  }
 }
 function stills(t){
  if(t<19.12){
   const r=(t-18.44)/.68;
   plate('s_armor',1120-454*r,438+205*r,2354,.152,.99,-.31,-.21+.25*r,.87,.34+1.04*r,1.07,.074)
  }else if(t<19.88){
   const r=(t-19.12)/.76;
   plate('s_frost',1051+56*r,499+85*r,1580,1.25-.27*r,.21,-.21,.18-.23*r,.26,-.1+1.6*r,1.01,.094)
  }else if(t<20.8){
   const r=(t-19.88)/.92;
   plate('s_frost',872-16*r,542,739,1.012-.803*ease(r),.19-.09*r,.155-.25*r,0,.12,1.63-r*1.75,1.03,.103)
  }else rowGrid(t,t>=21.8)
 }
 function redSet(g,t){
   let scale=1,tx=0,ty=0,pitch=0,roll=0,yaw=0,q=0,focus=0;
   const a=sat((t-49.72)/1.32),b=sat((t-51.04)/2.6),front=t>=54.2;
   if(!front){
     q=1-(1-a)**2;
     scale=1.86-.19*q-.058*b;
     pitch=.663;roll=-.19;yaw=-.21;
     focus=2*ease(b);
     tx=1636-900*q-233*b;ty=361+425*q+118*b;
     if(t>=53.64){let p2=ease((t-53.64)/.12); scale=1.612+1.62*p2;tx=503-460*p2;ty=904+530*p2;roll=-.19+.17*p2;}
   }else{
     scale=1+Math.pow(1-sat((t-54.2)/.48),3)*.6;
     if(t===54.2)scale=1.65;
   }
   let frostCenter;
   const order=front?[0,1,2,3,4,5,6,7,8,9]:[0,5,6,1,2,4,9,3,7,8];
   for(const j of order){
     const [name,X,Y,H]=hex.tiles[j];
     const x=19.2*X,y=10.8*Y;
     let cx,cy,d,h=H*10.8;
     if(front){
       cx=960+(x-960)*scale;cy=540+(y-540)*scale;d=h*scale;
     }else{
       const u=(x-19.2*42)*scale,v=(y-10.8*67)*scale;
       const depth=1-.000105*u-.00025*v;
       cx=tx+(Math.cos(roll)*u-Math.sin(roll)*v*Math.cos(pitch))/depth;
       cy=ty+(Math.sin(roll)*u+Math.cos(roll)*v*Math.cos(pitch))/depth;
       d=h*scale/depth;
     }
     if(name==='frost')frostCenter=[cx,cy];
     let def=front?0:j===7?.42*(1-q)+focus*.34:j===8?.36*(1-focus):j===6?.31*(focus-2):j===9?.32:.18+.13*Math.abs((Y-40)/20);
     if(t>=53.64&&t<54.2)def*=.24;
     const shine=name==='frost'?ease((t-52.7)/.95):0;
     const sweep=front?(t-54.2)*2.46-.5+(53-X)*.019:(j===6?1.58-shine*.9:.19+1.05*q+.92*b-.01*X);
     plate('h_'+name,cx,cy,d,yaw,pitch,roll,def,front?0:.32,sweep,(front?1:.95)+shine*.52,.085)
   }
   return frostCenter;
 }
 function send(g,t,f){
   if(t>=54&&t<54.2){
    for(let j=0;j<H;j++)for(let i=0,k=4*j*W;i<W;i++,k+=4){
      const cell=((i+((j/5|0)%2)*3)%6-3)**2+((j%5)-2)**2;
      const v=cell<8&&buf[k]+buf[k+1]>94?217:5;
      buf[k]=buf[k+1]=buf[k+2]=v;
    }
   }
   pc.putImageData(im,0,0);
   const slice=f>=478&&f<=481,tear=f===520,hide=f===1354;
   if(slice||f===1352||f===1353||hide){
    for(let x=0,id=0;x<W;id++){
     const w=Math.min(W-x,6+(hash(59+id*2)*60|0));
     const dy=(hash(86*id+f)-.5)*(slice?(482-f)*151:419);
     const mx=hide?1.2*(786+x*.023):x*1.2;
     g.drawImage(plane,x,0,w,H,mx,108+dy,w*1.2,864);
     x+=w;
    }
   }else if(tear){
    for(let y=0,id=0;y<H;id++){
     let h=Math.min(H-y,7+(hash(id)*91|0));
     g.drawImage(plane,0,y,W,h,582*(hash(id+2)-.5),108+y*1.2,1920,1.2*h);y+=h;
    }
   }else g.drawImage(plane,0,108,1920,864);
 }
 return function(g,t,frame,back){
   const f=Math.round(t*25),red=t>=49;
   g.save();backgroundPass(g,t,red);
   const white=(a)=>{if(a<=0)return;g.save();g.globalAlpha=sat(a);g.fillStyle='#fff';g.fillRect(0,0,1920,1080);g.restore()};
   let frost;
   if(f>=585&&f<622){
     if(back){g.save();g.globalAlpha=.83;g.globalCompositeOperation='screen';g.drawImage(back,0,0,1920,1080);g.restore()}
     orbitPass(g,t);
     if(f>=620){
      for(let i=0;i<75;i++){
       let y=hash(i+f)*840+120;
       g.fillStyle=i%3===2?'#d81b4f':'#eeeeff';
       g.globalAlpha=hash(i*3+f)*.81;
       g.fillRect(2160*hash(i+1)-500,y,850*hash(i+3),1+17*hash(i+2));
      }
     }
   }else{
    buf.fill(0);
    if(!red)stills(t);else frost=redSet(g,t);
    send(g,t,f);
    scatter(g,t,false);
    const vin=g.createRadialGradient(960,533,324,960,541,1130);
    vin.addColorStop(0,'#05031100');vin.addColorStop(1,red?'#0d0005aa':'#010108cd');
    g.fillStyle=vin;g.fillRect(0,0,1920,1080);
    if(!red){
     glow(g,1600-110*Math.cos(t*4),795,845,193,'#990322',.17);
     if(f===584)white(.78)
    }else{
     if(f>=1341&&f<1345){
       g.fillStyle='#040309';g.globalAlpha=.88;g.fillRect(0,0,1920,1080);
       g.save();g.translate(960,517);
       for(let i=0;i<157;i++){
         g.rotate(hash(i)*TAU);
         g.fillStyle=i%3?'#f5f4ee':'#9c1931';
         g.globalAlpha=hash(i+4)*.74;
         const r=150+566*hash(i+f);
         g.beginPath();g.moveTo(r,0);g.lineTo(1430,-7);g.lineTo(1480,hash(17+i)*116);g.fill()
       }
       g.restore();g.globalAlpha=1;if(f===1343)white(.52);
     }else if(f>=1347&&f<1354){
       const r=f>=1350; const grad=g.createLinearGradient(0,0,1920,0);
       grad.addColorStop(0,r?'#02010600':'#020106e7');grad.addColorStop(1,r?'#020106f8':'#02010600');
       g.fillStyle=grad;g.fillRect(0,0,1920,1080)
     }
     if(f>=1318&&f<=1340){
       const p=ease((t-52.74)/.85);
       glow(g,...frost,705,39,'#ffb9b4',p*.77);
       glow(g,...frost,266,237,'#ff7e86',p*.78)
     }
     if(f>=1371){
       const p=ease((t-54.84)/.28);
       glow(g,950,1099-124*p,1690,387+650*p,'#ff7f36',p);
       white(p*p);
     }
    }
   }
   g.restore();
 }
};

