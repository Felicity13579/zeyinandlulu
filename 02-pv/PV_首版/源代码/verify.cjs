'use strict'
// Decode both streams. Test frame PTS, tail and layout, then take a contact print.
const {spawnSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs')
const ff=process.env.PV_FFMPEG||'ffmpeg',home=path.resolve(__dirname,'..')
const input=process.argv[2]||path.join(home,'对抗路直播间_英文PV_v1.mp4')
const p=JSON.parse(fs.readFileSync(path.resolve(home,'../PV_分镜方案/逐镜时间轴.json'),'utf8').replace(/^\uFEFF/,''))
function exec(args){
 const r=spawnSync(ff,['-xerror','-nostats','-hide_banner','-i',input,...args],{windowsHide:true,encoding:'utf8',maxBuffer:16000000})
 if(r.status!==0)throw Error(r.error||r.stderr)
 return r
}
const {stdout,stderr}=exec(['-map','0:v:0','-map','0:a:0','-vf','scale=160:90,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=-','-af','ebur128=peak=true:framelog=verbose','-f','null','-'])
const frames=Array.from(stdout.matchAll(/frame:\s*(\d+)\s+pts:\s*(\d+)\s+pts_time:\s*([.\d]+)\s+lavfi\.signalstats\.YAVG=([.\d]+)/g))
let black=[],cnt=0
for(let i=0;i<frames.length;i++){
 const m=frames[i]
 if(+m[1]!==i||Math.abs(+m[3]-i/p.fps)>0.0002)throw Error('timestamp '+i+' '+m[3])
 if(+m[4]<16.12)cnt++
 else if(cnt){if(cnt>=3)black.push([i-cnt,i-1]);cnt=0}
}
if(cnt)black.push([frames.length-cnt,frames.length-1])
console.log(stderr.split('Stream mapping:')[0],stderr.split('Summary:').pop())
console.log('Frames',frames.length,'seconds',frames.length/p.fps,'black ranges',black)
if(frames.length!==p.frames||cnt<6)throw Error('Frame count or tail did not match the timeline')
let picks=[172,324,433,505,563,697,833,942,1115,1367,1422,1501,1622,1682,1999,2060]
const select=picks.map(k=>'eq(n\\,'+k+')').join('+')
exec(['-loglevel','error','-vf','select='+select+',scale=480:270:flags=lanczos,tile=4x4','-frames:v','1','-q:v','2','-y',path.join(home,'画面预览.jpg')])
console.log('OK')

