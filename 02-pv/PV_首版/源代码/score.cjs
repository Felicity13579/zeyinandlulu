// Orbit / Break of Day — original instrumental score for the 25 fps cut.
// Usage: node score.cjs [ffmpeg executable]. No audio files or plug-ins used as inputs.
'use strict'
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process')
const SR=48000,N=86.28*SR|0, TAU=Math.PI*2, {min,max,abs,sin,cos,exp,tanh,pow}=Math
const ix=t=>Math.round(SR*t),hz=n=>440*pow(2,(n-69)/12)
let seed=918221
const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)/2147483648)
const buf=(n=N)=>new Float32Array(n),pair=()=>[buf(),buf()]
const music=pair(),drums=pair(),space=pair(),echo=pair(),duck=buf()
function send(a,t,v,p=0,room=.1,tap=0,bus=music){
  let s=ix(t),end=min(N-s,a.length),l=v*Math.sqrt(1-p),r=v*Math.sqrt(1+p)
  for(let i=max(0,-s);i<end;i++){
    let j=i+s,L=a[i]*l,R=a[i]*r
    bus[0][j]+=L;bus[1][j]+=R;space[0][j]+=L*room;space[1][j]+=R*room
    if(tap){echo[0][j]+=L*tap;echo[1][j]+=R*tap}
  }
}
function eq(y,type,f,q=.707,gain=0){
  let w=TAU*f/SR,h=sin(w)/(2*q),c=cos(w),A=pow(10,gain/40),z=1/(1+h/A)
  let a=-2*c*z,b=(1-h/A)*z
  let [d,e,k]=type=='lp'?[(1-c)*.5,1-c,(1-c)*.5]:type=='hp'?[(1+c)*.5,-1-c,(1+c)*.5]:[1+h*A,-2*c,1-h*A]
  d*=z;e*=z;k*=z
  for(let i=0,s=0,r=0;i<y.length;i++){
    let x=y[i],out=d*x+s;s=e*x-a*out+r;r=k*x-b*out;y[i]=out
  }
  return y
}
function sample(len,fun){
  let y=buf(ix(len))
  for(let i=0;i<y.length;i++) y[i]=fun(i/SR,i)*min(1,(y.length-i)/190)
  return y
}
function noisy(len,low,high){
  return eq(eq(sample(len,noise),'hp',low),'lp',high)
}
// Drum heads, wires, metal and air.
const db=(a,t,v,p=0,rv=.1)=>send(a,t,v,p,rv,0,drums)
const kickBody=eq(sample(.68,t=>tanh(1.58*sin(TAU*(48*t+1.22*(1-exp(-54*t))+1.38*(1-exp(-156*t))))*exp(-9.3*t)+noise()*.48*exp(-248*t))),'lp',6900)
const klick=noisy(.042,2200,8800)
function kick(t,v=1){
  db(kickBody,t,v*.90,0,.022)
  db(sample(.04,(x,i)=>klick[i]*exp(-155*x)),t,.47*v,0,.04)
  for(let i=0;i<10000;i++)duck[ix(t)+i]=max(duck[ix(t)+i],v*min(1,i/120)*exp(-i/3600))
}
function sn(t,v=1,p=0){
  let n=noisy(.58,1300,11900),m=noisy(.58,330,3700)
  let a=sample(.58,(x,i)=>{
    let ph=TAU*(185*x+.34*(1-exp(-90*x)))
    let wire=1.46*n[i]*exp(-12*x)+m[i]*exp(-18*x)
    return tanh(.92*sin(ph)*exp(-21*x)+.43*sin(ph*1.67)*exp(-30*x)+wire*(1+.5*cos(444*x)*exp(-35*x)))
  })
  db(a,t,.74*v,p,.39)
  if(v>.75)for(let side of [-1,1]){
    let clap=noisy(.42,850,7200)
    db(sample(.42,(x,i)=>clap[i]*(.7+.4*sin(405*x))*exp(-12*x)),t+.014+.005*side,.52*v,.68*side,.43)
  }
}
function hat(t,v=1,open=0,p=.37){
  let d=open?.56:.12,n=noisy(d,6450,14700)
  db(sample(d,(x,i)=>n[i]*exp(-(open?10:51)*x)),t,.23*v,p,.15)
}
function crash(t,v=1,p=-.58){
  let n=noisy(3.3,4600,14300),m=noisy(3.3,2000,9400)
  db(sample(3.3,(x,i)=>(n[i]+.38*m[i])*(.82+.09*sin(52*x)+.11*sin(133*x))*(.66*exp(-9*x)+.58*exp(-1.63*x))),t,v*.44,p,.44)
}
function tom(t,pitch=88,v=1,p=0){
  db(sample(1.22,x=>tanh(1.3*exp(-6*x)*(sin(TAU*(pitch*x+.46*(1-exp(-53*x))))+.36*sin(TAU*pitch*1.52*x)*exp(-5*x))+.58*noise()*exp(-95*x))),t,.53*v,p,.57)
}
function swell(t,len,v=.3){
  let y=noisy(len,630,12800)
  for(let side of [-1,1]){
    let z=0
    send(sample(len,(x,i)=>{
      let f=x/len
      z+=(y[i]-z)*(.04+.81*f*f)
      return f*f*z
    }),t-len+.013*side,v,side*.74,.32)
  }
}
function impact(t,v=1){
  kick(t,v);tom(t,78,.9*v,-.34);tom(t+.021,117,.75*v,.43);crash(t,.82*v)
  db(sample(2.6,x=>sin(TAU*(32*x+2.35*(1-exp(-8*x))))*exp(-2.33*x)),t,.44*v,0,.2)
}
function bell(t,n,v,p=0){
  let f=hz(n)
  let y=sample(3.6,x=>{
    let a=x*TAU*f
    return min(1,x*320)*(.68*sin(a)*exp(-2.4*x)+.23*sin(a*2.002)*exp(-3.5*x)+.12*sin(a*3.013)*exp(-5*x)+.16*sin(a*4.18)*exp(-11*x)+.18*sin(a*6.75)*exp(-24*x))
  })
  send(y,t,v,p,.67,.21)
}
function low(t,n,d,v=1){
  let f=hz(n),ph=0
  let y=sample(d+.055,x=>{
    ph+=f/SR*(1+.22*exp(-117*x))
    let a=TAU*ph
    return min(1,x*210)*exp(-max(0,x-d)*103)*(.55*sin(a)+.59*tanh(2.2*sin(a)+.67*sin(a*2)+.35*sin(a*3)+.28*sin(a*4+.7))+.10*sin(2*a))
  })
  eq(y,'hp',32);eq(y,'lp',1250)
  send(y,t,.42*v,0,.027)
}
// PolyBLEP saw oscillator. Individually detuned layers, nonlinear guitar cabinet.
function saw(x,h){
  let r=2*x-1
  if(x<h){x/=h;r-=(2-x)*x-1}
  else if(x>1-h){x=(x-1)/h;r-=(x+2)*x+1}
  return r
}
function guitar(t,n,d,v=1,mute=false){
  for(let s of [-1,1]){
    let f=hz(n+s*.045)/SR,amp=mute?6.4:4.1,a=.31+.14*noise(),b=.68+.1*noise(),c=.8,z=0
    let y=sample(d+.082,x=>{
      let h=f*(1+.012*exp(-35*x)+.0009*sin(21*x))
      a+=h;b+=h*1.498;c+=h*2.006
      if(a>=1)a--;if(b>=1)b--;if(c>=1)c--
      let pluck=(.84*saw(a,h)+.54*saw(b,h*1.498)+.31*saw(c,h*2)+.52*noise()*exp(-87*x))*exp(-(mute?7:1.8)*x)
      z+=.32*(pluck-z)
      return tanh(amp*(pluck-.53*z))*min(1,x*660)*exp(-max(0,x-d)*66)
    })
    eq(y,'hp',119);eq(y,'pk',315,.67,-5);eq(y,'pk',1300+s*150,.84,4)
    eq(y,'lp',3970+s*510);eq(y,'lp',4550)
    send(y,t+.006*s+.002*noise(),v*.142,.87*s,.205)
  }
}
function strings(t,notes,d,v,attack=.15,cut=1800,release=.36){
  notes.forEach((n,j)=>{
    for(let s of [-1,1]){
      let f=hz(n+noise()*.041+s*.046)/SR,a=.5+.5*noise(),b=.5+.5*noise(),z=0
      let y=sample(d+release,x=>{
        let h=f*(1+.0028*sin(31*x+j*2+s)+.001*sin(12*x+j))
        a+=h;b+=h*1.004;if(a>=1)a--;if(b>=1)b--
        let q=saw(a,h)+.76*saw(b,h)
        z+=.25*(q-z)
        return z*min(1,x/attack)*(.75+.25*min(1,x/d))*exp(-5*max(x-d,0)/release)
      })
      eq(y,'lp',cut,.78);eq(y,'hp',135)
      send(y,t+.01*s+.008*noise(),.090*v,.77*s,.57)
    }
  })
}
function lead(t,n,d,v=1,from=n,air=.24){
  let f=hz(n)/SR,offset=pow(2,(from-n)/12)-1
  for(let j=-1;j<=1;j++){
    let a=.21+.2*j,b=.16-j*.1,z=0
    let y=sample(d+.18,x=>{
      let h=f*(1+.0034*j+offset*exp(-59*x)+.0069*min(1,x/.31)*sin(x*34+.42*j))
      a+=h;b+=h*2.001;if(a>=1)a--;if(b>=1)b--
      let sig=.58*saw(a,h)+.17*saw(b,h*2)+.45*sin(TAU*(a-.5))
      z+=(sig-z)*(.16+.17*exp(-15*x)+.079*min(1,x/d))
      return tanh(z*1.72)*min(1,x/.025)*exp(-max(x-d,0)*31)
    })
    eq(y,'hp',310);eq(y,'pk',2440,.95,-3);eq(y,'lp',4700)
    send(y,t+.004*j,(j?.086:.192)*v,j*.73,.43,air)
  }
}
// Low root and upper voicing. D major ninth is the opening harmony of the refrain.
const Ch={
  F:[30,49,54,57,64,68],D:[26,50,54,57,61,64],A:[33,49,52,57,61,64],
  E:[28,47,52,56,59,66],B:[35,50,54,59,62,69],C:[25,49,56,59,65,68],
  X:[32,47,52,56,64,71],Y:[37,49,52,57,61,69],S:[25,49,54,56,59,66]
}
const at=(a,b,count=4)=>(b-a)/count
function motif(t,e,notes,density=1,div=8){
  let k=at(t,e,div),prev=0,end=-1
  for(let [b,n,d,v=1] of notes){
    let linked=end>=b-.22 && abs(prev-n)<=5
    lead(t+b*k,n,k*d*.94,density*v,linked?prev:n-1)
    prev=n;end=b+d
  }
}
function chime(t,key,d,v,rate=4){
  const notes=Ch[key].slice(1)
  let seq=[1,3,2,4,0,2,4,3]
  for(let n=0;n<rate;n++)bell(t+n*d/rate,notes[seq[n%8]]+12,v*(n==0?1:.68),n%2?.45:-.47)
}
function hit(t,key,d,v){
  let [n,...notes]=Ch[key]
  low(t,n,d,v);guitar(t,n+12,d,v)
  strings(t,notes,d,v,.017,3100,.14)
}
// Distinct kick, snare and bass patterns. Drum ornaments move off grid by up to 6 ms.
function bar(t,e,key,section,count,fill=false){
  const [n,...notes]=Ch[key],k=at(t,e),b=x=>t+x*k,r=count%4
  let big=section>=3,drive=section>=2,verse=section==1
  const seq=big?[[0,1.5,2,2.75],[0,.75,2,2.5,3.5],[0,1.5,2.5,3.5],[0,.75,1.5,2,2.75,3.5]][r]:
     drive?[[0,.75,1.5,2.5,3],[0,1,1.5,2.75,3.5],[0,.5,1.5,2.5,3.5],[0,.75,1.5,2.5]][r]:
     verse?[[0,1.5,3.5],[0,.75,2.75],[0,1.5,2.75],[0,.75,1.5,3.5]][r]:[0,2.5]
  for(let x of seq)if(!fill||x<3)kick(b(x),x==0?1:big?.88:verse?.67:.83)
  if(big || section==2){
    for(let x of [1,3])sn(b(x)+.006,x==1?.91:1)
    if(r==2)sn(b(2.75),.25)
  }else if(verse)sn(b(2)+.012,.76)
  for(let i=0;i<8;i++){
    let p=i%2
    if(fill&&i>5)break
    hat(b(i/2)+.004*noise(),(big?1.00:verse?.64:.85)*(p?.74:1.02),i%4==2&&(big||r==1))
    if((r==1||big)&&i==7)hat(b(3.75),.45)
  }
  if(fill){
    sn(b(3.25),.46,.25)
    for(let j=0;j<3;j++)tom(b(3.25+.25*j),[143,106,79][j],.84,.45-.42*j)
    kick(b(3.5),.70)
  }
  if(drive&&r%2==0)crash(t,r==0?1:.57,r==0?-.59:.65)
  if(big){
    for(let j=0;j<4;j++)hat(b(j)+.004,.68,true,-.53)
    for(let j of [0,2])guitar(b(j),n+12,k*(j==0?1.84:fill?.94:1.75),1.13)
    for(let j of [1.5,3.5])if(!fill||j<3)guitar(b(j),n+12,.29*k,.64,true)
    for(let i=0;i<8;i++)low(b(i/2),n+(i==7&&r%2?12:0),k*.446,i%2?.83:1)
    strings(t,notes,3.95*k,1.19,.047,2680,.28)
    strings(t,[notes[2]+12,notes[3]+12],3.54*k,.48,.33,2300,.5)
    bell(t,notes[4]+12,.168,r%2?.58:-.58)
  }else if(drive){
    let notesAt= r%2?[0,.5,.75,1.5,2,2.5,2.75,3.5]:[0,.75,1,1.5,2.5,3,3.5]
    notesAt.forEach((x,i)=>{
      if(fill && x>=3)return
      let sustain=((notesAt[i+1]||4)-x)*k
      let muted=sustain<.3 || (i>0&&r%2)
      let m=(r===3&&x>=2.5)?n+7:n
      low(b(x),m,sustain*.78,muted?.80:1)
      guitar(b(x),m+12,sustain*(muted?.68:.94),muted?.83:1.34,muted)
    })
    strings(t,notes.slice(0,4),3.85*k,.72,.108,1280)
    for(let x of [0,1.5,2.5])strings(b(x),[notes[1]+12,notes[2]+12],k*.37,.71,.024,2390,.128)
  }else{
    low(b(0),n,k*1.35,.89);low(b(1.5),n,.45*k,.75);low(b(2),n,1.43*k,.79)
    low(b(3.5),n+(r%2?12:0),.39*k,.69)
    strings(t,notes,3.82*k,.82,.11,1510,.41)
    if(r==0||r==2)chime(t,key,k*3,.142,3)
    if(count>2)for(let x of [.5,1.5,2.5,3.5])guitar(b(x),n+12,.36*k,.53,true)
  }
}
function pairBars(t,e,first,second,sec,c,fill=false){
  let m=(t+e)/2
  bar(t,m,first,sec,c);bar(m,e,second,sec,c+1,fill)
}
console.time('Orbit')
// Title. Two isolated chimes over a gradually revealed low fifth.
strings(.02,[42,49,56,57],4.7,.46,1.55,560,1.1)
bell(.43,78,.32,-.22);bell(.47,66,.19,.19)
bell(2.65,73,.245,.27);bell(2.92,80,.126,-.19)
low(2.68,30,2.14,.28);swell(5.08,1.45,.31)
// Fanfare.
impact(5.08,.88)
for(let i=0;i<4;i++){
  let t=5.08+i*1.7,[n,...notes]=Ch[['F','D','B','C'][i]]
  strings(t,notes,1.55,.97,.085,1480+i*230)
  low(t,n,1.48,.76)
  for(let x of [0,.75,1.5,2,2.75,3.5]){
    if(i===3&&x>2)continue
    strings(t+x*.425,[notes[0],notes[1],notes[2]+12],.129,x==0?1.2:.84,.018,2300,.19)
  }
  tom(t,87,.72,.24)
  tom(t+1.06,117,.54,-.34)
  if(i===2)crash(t,.56)
}
bell(8.48,83,.27);swell(10.56,1.72,.37)
for(let x of [10.56,10.96,11.27,11.49]){sn(x,.68);kick(x,.78);guitar(x,37,.118,1.1,true)}
swell(11.88,.54,.46)
// Cut-driven industrial riff.
impact(11.88,.67)
pairBars(11.88,15,'F','D',2,0)
pairBars(15,18.44,'B','C',2,2,true)
pairBars(18.44,21.8,'F','E',2,4)
pairBars(21.8,24.88,'D','C',2,6,true)
motif(11.88,15,[[0,66,1.38],[1.5,69,.49],[2,73,1.4],[4,69,2],[6,68,.46],[6.5,66,.69]],.50)
motif(15,18.44,[[0,62,2],[2.5,64,.5],[3,66,.6],[4,65,2.5]],.52)
chime(18.44,'F',1.68,.17,6);chime(20.12,'E',1.68,.15,6)
motif(21.8,24.88,[[0,66,.88],[1,69,.43],[1.5,73,1.2],[3,76,.9],[4,77,1.45],[5.5,73,.44],[6,68,.52]],.61)
swell(24.8,1.36,.6);impact(24.88,.9);hit(24.88,'F',.25,.83)
bell(25.26,73,.22,-.4);bell(25.66,76,.12,.37);swell(26.44,.49,.19)
// Verse. Short phrases leave the singer space.
bar(26.44,28.24,'F',1,0)
kick(28.24,.69);strings(28.24,Ch.E.slice(1),.75,.72);low(28.24,28,.72,.76);hat(28.68,.69,true)
pairBars(29.16,32.76,'D','A',1,2)
pairBars(32.76,36.08,'B','F',1,4)
bar(36.08,37.776,'D',1,6)
bar(37.776,39.472,'E',1,7)
sn(39.472,.66);tom(39.68,141,.56,.2);tom(39.902,89,.65,-.25)
motif(26.44,29.16,[[0,66,.91],[1,68,.48],[1.5,69,.52],[2,73,2.87],[6,71,.56],[6.6,68,.96]],.76)
motif(29.16,32.76,[[0,66,.51],[.5,69,.91],[1.5,71,.45],[2,73,1.61],[4,76,1.1],[5.1,73,1.78]],.79)
motif(32.76,36.08,[[0,71,1.1],[1.5,73,.45],[2,74,1.43],[3.5,73,.46],[4,69,1.2],[5.5,66,1.82]],.81)
motif(36.08,38.04,[[0,66,.69],[.78,69,.42],[1.2,73,.54],[1.9,74,.53],[2.6,73,.38],[3,69,.92]],.84,4)
motif(38.04,40.32,[[0,68,.84],[1,71,.69],[1.9,76,1.48]],.78,4)
swell(40.32,1.12,.28)
impact(40.32,.87);hit(40.32,'D',.61,1)
sn(41.12,.94);kick(41.12,.82);hit(41.12,'E',.70,1.04)
lead(40.32,78,.68,.76,76);lead(41.12,76,.81,.86,78)
bell(41.96,71,.21);swell(42.76,.82,.27)
bar(42.76,44.488,'B',1,8)
kick(44.488,.61);hat(44.702,.68,true);guitar(44.488,47,.31,.68,true)
pairBars(44.92,48.52,'D','E',1,10,true)
motif(42.76,44.92,[[0,71,.44],[.5,73,.5],[1,74,.71],[2,73,.49],[2.5,71,.46],[3,69,.57],[3.6,68,.42],[4,66,.75]],.75,5)
motif(44.92,48.52,[[0,69,.71],[.8,71,.48],[1.5,73,1.1],[2.6,76,.44],[3,74,.7],[4,73,.9],[5,71,.65],[5.75,68,.68],[6.5,71,1.34]],.82)
hit(48.52,'F',1.05,.96);impact(48.52,.72);lead(48.52,73,1.08,.96,71)
// Rising toms and strings stop before the two HEAR / ME stabs.
for(let j=0;j<2;j++){
  let t=49.72+j*1.96,key=j?'C':'D'
  hit(t,key,1.74,.84);chime(t,key,1.96,.17,8);kick(t,.89)
  for(let k=0;k<(j?7:8);k++){
    let u=t+.245*k
    tom(u,[95,128,88,151][k%4],.54+.024*k,(k%2?.3:-.4))
    if(j||k%2==0)sn(u,.28+.033*k)
    if(j&&k>=3)sn(u+.1225,.25+.035*k)
  }
}
motif(49.72,53.64,[[0,69,1.4],[1.5,73,.49],[2,74,1.37],[3.5,73,.51],[4,68,1.24],[5.5,73,1.34]],.8)
swell(53.45,2.57,.57)
for(let [t,n,key] of [[53.64,73,'C'],[54,78,'F']]){impact(t,.83);sn(t,1.12);hit(t,key,.25,1.39);lead(t,n,.24,1.07)}
swell(55.16,.87,.49)
// Refrain and answer. The second phrase expands the first upward.
impact(55.16,.56)
pairBars(55.16,58.48,'D','E',3,0)
pairBars(58.48,61.60,'F','A',3,2,true)
pairBars(61.60,64.72,'D','E',3,4)
pairBars(64.72,68.24,'A','Y',3,6,true)
const hookA=[[0,78,1.46],[1.5,76,.5],[2,73,1.48],[3.5,69,.48],[4,71,.69],[4.75,73,.62],[5.5,76,1.49],[7,71,.85]]
const hookB=[[0,73,1.41],[1.5,76,.53],[2,78,.99],[3,76,.44],[3.5,73,.51],[4,69,2.7],[7,73,.58]]
const hookC=[[0,78,1.49],[1.5,76,.45],[2,73,.98],[3,74,.47],[3.5,76,.48],[4,80,1.43],[5.5,78,.52],[6,76,1.69]]
const hookD=[[0,76,.85],[1,81,1.54],[2.5,80,.51],[3,76,1],[4,73,2.66],[7,76,.85]]
motif(55.16,58.48,hookA,1.07)
motif(58.48,61.6,hookB,1.07)
motif(61.6,64.72,hookC,1.04)
motif(64.72,68.24,hookD,1.03)
motif(61.6,64.72,[[0,69,1.4],[2,66,1.35],[4,71,1.32],[6,68,1.52]],.29)
motif(64.72,68.24,[[1,73,1.5],[3,69,1.02],[4,64,2.58]],.35)
bell(65.72,85,.26,-.21)
swell(68.24,1.48,.39)
// Vortex, final climb, fractured cadence.
impact(68.24,.65)
bar(68.24,70,'B',3,8);bar(70,71.84,'D',3,9)
pairBars(71.84,75.6,'F','E',3,10,true)
motif(68.24,70,[[0,71,.76],[.78,73,.43],[1.5,74,.88],[2.5,76,.43],[3,78,.9]],1.04,4)
motif(70,71.84,[[0,69,.75],[.75,73,.46],[1.5,74,.89],[2.5,76,.49],[3,78,.94]],1.04,4)
motif(71.84,75.6,[[0,81,1.48],[1.5,80,.49],[2,78,1.17],[3.25,76,.71],[4,80,.94],[5,76,.91],[6,71,1.15]],1.12)
motif(71.84,75.6,[[0,73,1.45],[2,69,1.13],[4,71,.92],[5,68,.91],[6,64,1.06]],.36)
crash(74.32,.69,.4);swell(75.52,1.43,.37)
kick(75.6,.89);hit(75.6,'D',.29,1.06);sn(75.6,.94);lead(75.6,78,.5,1.03)
impact(76.2,.75)
bar(76.2,77.8,'D',3,12);bar(77.8,79.4,'E',3,13)
motif(76.2,79.4,[[0,81,2.82],[3,78,.94],[4,80,3.02]],1.16)
motif(76.2,79.4,[[0,73,2.8],[3,69,.91],[4,71,2.98]],.46)
for(let [u,len,root] of [[79.4,.23,'S'],[79.8,.19,'S'],[80.18,.15,'C'],[80.39,.13,'C'],[80.60,.105,'C']]){
  kick(u,.89);sn(u,.81);hit(u,root,len,1.19)
}
swell(80.76,1.93,.47)
// Logo and final title echo.
impact(81.2,1.16);sn(81.2,.77);crash(81.235,.92,.58)
low(81.2,30,1.64,.94);guitar(81.2,42,1.55,1.37)
strings(81.2,Ch.F.slice(1),1.89,1.19,.046,2040,1.49)
bell(81.2,78,.46,-.2);bell(81.22,73,.32,.23);bell(82.03,85,.13,.34)
console.timeLog('Orbit','Instruments complete')
// Diffuse late field. 8 damped delay paths mixed with an orthogonal Householder matrix.
function spatial(){
  const taps=[1423,1709,2029,2333,2621,2957,3241,3797],cells=taps.map(d=>buf(d))
  const y=buf(8),wr=new Uint32Array(8),fb=taps.map(d=>pow(.001,d/(SR*2.03)))
  const u=ix(.313),v=ix(.421)
  for(let i=0;i<N;i++){
    let l=i>u?echo[1][i-u]:0,r=i>v?echo[0][i-v]:0
    echo[0][i]+=.36*l;echo[1][i]+=.36*r
    let sum=0
    for(let k=0;k<8;k++){
      y[k]+=.48*(cells[k][wr[k]]-y[k]);sum+=y[k]
    }
    let a=space[0][i]+l*.53,b=space[1][i]+r*.53
    for(let k=0;k<8;k++){
      cells[k][wr[k]]=(k&1?b:a)*.33+(y[k]-sum*.25)*fb[k]
      if(++wr[k]>=taps[k])wr[k]=0
    }
    space[0][i]=l+.54*(y[0]-y[1]+y[4]-y[6])
    space[1][i]=r+.54*(y[2]-y[3]-y[5]+y[7])
  }
  for(let b of space){eq(b,'hp',205);eq(b,'lp',7400)}
}
spatial()
const all=pair()
for(let c=0;c<2;c++){
  let a=all[c]
  for(let i=0;i<N;i++){
    let t=i/SR
    let mix=music[c][i]*(1-.53*duck[i])+space[c][i]*(1-.28*duck[i])+drums[c][i]*.96
    let tail=t>=86.04?0:t>83.48?.5+.5*cos(Math.PI*(t-83.48)/2.56):1
    a[i]=2*tanh(mix*.56)*tail
  }
  eq(a,'hp',27);eq(a,'pk',260,.76,-1.45);eq(a,'pk',1150,.77,-.8);eq(a,'pk',7850,.7,1.4)
}
const ff=process.argv[2]||process.env.PV_FFMPEG||'ffmpeg'
const out=path.join(__dirname,'..','原创配乐.wav')
function render(g){
  // 6 ms lookahead limiter, stereo linked.
  const audio=Buffer.alloc(N*4+44)
  audio.write('RIFF');audio.writeUInt32LE(N*4+36,4);audio.write('WAVEfmt ',8)
  audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(2,22)
  audio.writeUInt32LE(SR,24);audio.writeUInt32LE(4*SR,28);audio.writeUInt16LE(4,32)
  audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(4*N,40)
  let lt=buf(N),m=1,prev=1
  for(let i=N-1;i>=0;i--){
    let peak=max(abs(all[0][i]),abs(all[1][i]))*g
    m=min(1,.789/(peak+1e-8),m+.00275);lt[i]=m
  }
  let lowGain=1
  for(let i=0;i<N;i++){
    prev=min(lt[i],prev+.00019*(1-prev))
    lowGain=min(lowGain,prev)
    for(let c=0;c<2;c++)audio.writeInt16LE(i>=ix(86.04)?0:Math.round(32767*prev*g*all[c][i]),44+4*i+2*c)
  }
  let res=spawnSync(ff,['-hide_banner','-nostats','-i','pipe:0','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{input:audio,maxBuffer:2000000})
  if(res.status!==0)throw Error(res.error||res.stderr.toString())
  let report=res.stderr.toString().split('Summary:').pop()
  console.log('Gain',g,'Limiter minimum',lowGain,report)
  return {audio,lufs:Number(report.match(/I:\s+([-0-9.]+) LUFS/)[1])}
}
let gain=.68,master=render(gain)
for(let i=0;i<3&&abs(master.lufs+15)>.24;i++){
  gain*=pow(10,(-15-master.lufs)/20);master=render(gain)
}
fs.writeFileSync(out,master.audio)
console.timeEnd('Orbit')
