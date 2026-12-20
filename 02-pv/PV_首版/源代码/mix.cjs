// Usage: node mix.cjs [ffmpeg path]. Render score.cjs first.
// Dry mix + stereo synthesis. Source clip audio is never read.
'use strict'
const fs=require('node:fs'), path=require('node:path'), {spawnSync}=require('node:child_process')
const p=(...s)=>path.resolve(__dirname,'..',...s)
const plan=JSON.parse(fs.readFileSync(p('..','PV_分镜方案','逐镜时间轴.json'),'utf8').replace(/^\uFEFF/,''))
const cuts=Object.fromEntries(plan.shots.map(s=>[+s.id.slice(1),s.frame/plan.fps]))
const master=fs.readFileSync(p('原创配乐.wav'))
const {sin,cos,abs,max,min,round,exp,sqrt,PI,tanh}=Math, sr=48000, tau=2*PI
const N=round(plan.frames*sr/plan.fps), end=round(cuts[67]*sr)
if(master.readUInt32LE(24)!==sr||master.readUInt16LE(22)!==2||master.readUInt16LE(34)!==16||master.toString('ascii',36,40)!=='data'||master.length!==N*4+44)throw Error('Need exact score.cjs PCM')
const L=new Float32Array(N), R=new Float32Array(N)
let seed=313
function rand(){seed=(Math.imul(seed,1664525)+1013904223)|0;return seed/2147483648}
function play(time,len,pan,v,voice){
  const n=round(len*sr),start=round(time*sr)
  for(let i=0;i<n&&start+i<N;i++){
    const u=i/n,t=i/sr,a=typeof pan==='function'?pan(u):pan
    const sample=voice(t,u)*v*min(1,i/30,(n-i)/200)
    L[start+i]+=sample*sqrt(1-a)
    R[start+i]+=sample*sqrt(1+a)
  }
}
function clang(t,base,amp,pan=0,dec=.30,reverse=false){
  const len=dec*4.7
  let phases=[1,1.483,2.148,3.326,4.12,5.88,7.06].map(k=>k*tau*base)
  play(t-(reverse?len:0),len,pan,amp,(x,u)=>{
    if(reverse)x=len-x
    let y=0
    for(let j=0;j<phases.length;j++)y+=sin(phases[j]*x)*exp(-x*(1+.53*j)/dec)/(1+.48*j)
    return y*min(1,x*3900)*.64+.79*rand()*exp(-x*360)
  })
}
function depth(t,v,pitch=45){
  let z=0
  play(t,1.7,0,v,x=>{
    z+=.049*(rand()-z)
    return sin(tau*(pitch*x+2*(1-exp(-x*19))))*exp(-5*x)+1.6*z*exp(-7*x)
  })
}
// A resonating air path with falling filter frequency for the pass-by.
function air(t,len,gain,dir=1,edge=1,peak=.5){
  for(let side of [-1,1]){
    let s=0,g=0,h=0,lo=0
    play(t-len*peak,len,u=>.24*side+.66*dir*tanh((u-peak)*6),gain,(x,u)=>{
      const z=u-peak,f=exp(-4.6*abs(z)),d=.06+.89*exp(-z*z*18)
      const w=min(.92,(.021+.168*(1-u))*edge)
      const n=rand();lo+=.004*(n-lo);h+=(.028+.56*d)*(n-h)
      g+=w*(h-s-.73*g);s+=w*g
      return (1.38*s+.24*h+lo*.95)*f*sin(PI*u)
    })
  }
}
function chips(t,n,span,v,hz=1600){
  for(let j=0;j<n;j++){
    const u=(rand()+1)/2,at=t+span*u*u
    clang(at,hz*(.44+.97*(1+rand())),v*(1-.79*u)*(.72+rand()*.24),rand()*.91,.022+.044*(1+rand()))
  }
}
function grit(t,len,v){
  for(let side of [-1,1]){
    let z=0,l=0
    play(t,len,side*.67,v,(x,u)=>{
      z+=.022*(rand()-z);l+=.005*(z-l)
      return (z-l)*sin(PI*u)*(.9+.3*sin(13*x+side)+.28*sin(31*x))
    })
  }
}
// Air around the existing opening twin bells, no duplicated musical chime.
clang(cuts[2]+.06,1108.7,.024,.26,.41)
grit(cuts[3],5.51,.097);air(7.21,1.44,.085,-1,.51)
chips(cuts[5],9,.43,.029,1370)
air(cuts[8],1.16,.19,1,.59,.66)
air(13.58,.89,.17,-1,.74);air(cuts[9],.48,.154,1,1.72)
air(16.01,.67,.153,-1,.48)
air(17.16,.38,.212,1,2.9);chips(17.2,4,.068,.042)
air(cuts[13]-.016,.86,.212,-1,1.52)
clang(cuts[13],370,.116,-.31,.33);clang(cuts[13]+.033,1108,.055,.41,.31)
chips(cuts[14],6,.128,.033,1140)
clang(cuts[15],277.18,.1,.18,.2)
clang(cuts[16],830.6,.092,-.21,.24)
air(cuts[17],.69,.165,-1,.73);chips(cuts[17]+.021,11,.63,.038,1050)
air(cuts[18],.7,.17,1,.61)
depth(cuts[19],.11,41);chips(cuts[19],15,.42,.026,890)
// Sparse punctuation, preserve the quieter lyric holds.
clang(26.36,1108.73,.049,-.5,.21)
air(27.4,.255,.13,1,1.77)
air(cuts[22],.30,.17,-1,2.15)
air(cuts[25]+.055,.52,.18,-1,1.16)
air(cuts[27]+.1,.56,.19,1,1.19)
air(35.70,.37,.19,1,2.3);clang(cuts[32],739.99,.062,.29,.32)
for(let i=0;i<5;i++)clang(cuts[34]+.08*i,1479.97+i*6,.042,-.72+.36*i,.017)
depth(cuts[37],.099,41);air(cuts[40],.54,.119,1,1.3,.65)
air(cuts[44]+.19,.85,.113,-1,.62)
// Rack focus, ringing bevel and magazine-page cuts.
air(cuts[47],1.09,.19,-1,.65,.6);clang(cuts[47],293.66,.11,.19,.23)
clang(cuts[48],1479.98,.055,.6,.28)
clang(53.53,1108.73,.066,-.2,.29,true)
air(cuts[49],.41,.18,1,1.13,.74)
depth(cuts[50],.128,41);air(cuts[51],.31,.21,-1,1.44)
for(const id of [52,53,54,55]){
  let t=cuts[id]
  air(t+.015,id===52?.32:.54,id===55?.135:.119,id%2?-1:1,1.94)
  if(id!==55){
    clang(t+.03,427,.074,-.09,.019);clang(t+.076,648,.051,.15,.028)
  }
}
// Arc, rock fracture, centrifugal fragments and the final iris.
grit(cuts[56],6.1,.14)
for(let j=0;j<6;j++)air(cuts[56]+.87*j,1.3,.174,j%2?1:-1,.42+.17*j)
depth(cuts[59],.139,49);grit(cuts[59],1.91,.24)
chips(75.27,12,.74,.031,990)
air(cuts[60],.86,.25,-1,.69,.72);depth(cuts[60],.223,40)
clang(cuts[60],237,.101,.1,.27);chips(cuts[60],68,1.27,.045,1960)
air(cuts[61],.65,.135,1,.77)
for(let i=0;i<15;i++)clang(cuts[61]+.096*i-.002*i*i,530+i*27,.039,.65*sin(.58*i),.022)
air(cuts[62],.76,.17,-1,1.4);clang(78.61,830.6,.103,.0,.32)
air(cuts[63]+.12,.76,.19,-1,.8)
clang(cuts[65],554.36,.075,-.17,.25,true)
air(cuts[65],.93,.27,1,1.06,.78)
depth(cuts[65],.181,46);clang(cuts[65]+.023,277.18,.084,.16,.36)
// Diffuse tails, mixed with the premastered stereo stems. A linked peak cap
// protects transients. Final 240 ms is all-zero PCM.
const wav=Buffer.alloc(master.length)
master.copy(wav,0,0,44)
let gain=1,peak=0
for(let i=0;i<end;i++){
  if(i>5618){
    L[i]+=.133*R[i-3617]+.11*L[i-5257]
    R[i]+=.133*L[i-4211]+.11*R[i-5617]
  }
  let l=master.readInt16LE(44+i*4)/32768,r=master.readInt16LE(46+i*4)/32768
  let g=min(1,(end-i)/sr)
  l=(l+L[i]*g)*.976;r=(r+R[i]*g)*.976
  gain=min(.789/max(1e-12,abs(l),abs(r)),gain+.00036,1)
  peak=max(peak,abs(l*gain),abs(r*gain))
  wav.writeInt16LE(round(l*gain*32767),44+i*4)
  wav.writeInt16LE(round(r*gain*32767),46+i*4)
}
const ff=process.argv[2]||process.env.PV_FFMPEG||'ffmpeg'
const a=spawnSync(ff,['-hide_banner','-nostats','-i','pipe:0','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{input:wav})
if(a.status!==0)throw Error(a.error||a.stderr.toString())
let report=a.stderr.toString().split('Summary:').pop()
console.log(N,peak,report)
const lufs=Number(report.match(/I:\s+([-0-9.]+) LUFS/)[1]),tp=Number(report.match(/Peak:\s+([-0-9.]+) dBFS/)[1])
if(lufs< -16||lufs> -14||tp> -1)throw Error('Check output loudness')
fs.writeFileSync(p('混音.wav'),wav)
