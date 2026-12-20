from pathlib import Path
import os, math, sys, time, json
import numpy as np
from PIL import Image,ImageDraw
import moderngl as gl
from math import sin,cos,pi,exp
BASE=Path(__file__).resolve().parent
WORK=Path(os.environ.get('PV_TEMP',BASE.parent/'work'))
WORK.mkdir(exist_ok=True,parents=True)
plan=json.loads((BASE.parents[1]/'PV_分镜方案/逐镜时间轴.json').read_text(encoding="utf-8-sig"))
rng=np.random.default_rng(7302)
r=rng.random
A=lambda a:np.asarray(a,dtype='f4')
V=lambda *xyz:np.asarray(xyz,dtype='f4')
def mix(a,b,x):return a+(b-a)*x
def sat(x):return min(1,max(0,x))
def s(x):x=sat(x);return x*x*(3-2*x)
def norm(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def cross(a,b):return np.cross(a,b)
def look(eye,target,roll,focal):
    fw=norm(A(target)-A(eye)); right=norm(cross(fw,V(0,1,0))); up=norm(cross(right,fw))
    M=np.stack([focal*(cos(roll)*right+sin(roll)*up)*9/16,focal*(-sin(roll)*right+cos(roll)*up),fw],axis=0)
    return np.array(M,dtype='f4')
def rot(a,b,c):
    return A([[cos(a),0,sin(a)],[0,1,0],[-sin(a),0,cos(a)]])@A([[1,0,0],[0,cos(b),-sin(b)],[0,sin(b),cos(b)]])@A([[cos(c),-sin(c),0],[sin(c),cos(c),0],[0,0,1]])
ctx=gl.create_standalone_context()
def prog(v,f):return ctx.program(vertex_shader=v,fragment_shader=f)
def read(p):return (BASE/p).read_text(encoding='utf-8-sig')
quad='#version 330\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}'
def setU(p,**kwargs):
    for k,x in kwargs.items():
        if k not in p:continue
        if isinstance(x,np.ndarray):
            if x.ndim==2:p[k].write(A(x.T).tobytes())
            else:p[k].value=tuple(x)
        else:p[k].value=x
def full(p):return ctx.vertex_array(p,[])
noise=ctx.texture((1024,1024),4,rng.integers(0,256,(1024,1024,4),dtype='u1').tobytes())
noise.build_mipmaps();noise.filter=(gl.LINEAR,gl.LINEAR)
noise.use(3)
common=read('light.glsl')
main=prog(read('geo.vert'),common+read('surface.glsl'))
sky=prog(quad,common+read('sky.glsl'));skyVA=full(sky)
lens=prog(quad,read('lens.glsl'));lensVA=full(lens)
for pr in [main,sky,lens]:setU(pr,tex=3,scene=0)
def mesh(T):
    T=A(T).reshape(-1,3,7)
    vbo=ctx.buffer(T.tobytes())
    return ctx.vertex_array(main,[(vbo,'3f 1f 3f','pos','seed','bary')])
def tris(pts,faces,seeds=None):
    p=pts[:,np.asarray(faces)].reshape(-1,3,3)
    count=len(pts);nt=len(p)
    sd=r((count,1)) if seeds is None else A(seeds).reshape(-1,1)
    return np.concatenate((p,np.repeat(sd,len(faces),0)[:,None,:]+np.zeros((1,3,1)),np.broadcast_to(np.eye(3),(nt,3,3))),axis=-1).astype('f')
def spires(cent,axes,rw,side=6,tip=.05,vari=.18,sd=None):
    # Local axes point from the base to the tip.
    n=len(cent);phase=r((n,1))*6.283
    u=norm(cross(axes,r((n,3))-.5));v=norm(cross(u,axes));x=np.arange(side)*2*pi/side+phase+r((n,side))*.26
    dirs=(np.cos(x)[:,:,None]*u[:,None,:]+np.sin(x)[:,:,None]*v[:,None,:])*(1+vari*(r((n,side,1))-.5))*rw[:,None,None]
    pts=[];F=[]
    shift=(r((n,1))-.5)*.23
    for a,d in [(0.,.93),(.73,1.),(1.,tip)]:
        h=a+(r((n,side))-.5)*vari*min(a+.1,.32)+shift*np.cos(x)*a
        pts.append(cent[:,None,:]+h[:,:,None]*axes[:,None,:]+dirs*(d+(r((n,side,1))-.5)*vari*.5))
    for i in range(2*side):
        j=side*(i//side)+(i+1)%side
        F.extend([[i,j,i+side],[j,j+side,i+side]])
    F.extend([[2*side,2*side+i,2*side+i+1] for i in range(1,side-1)])
    return tris(np.concatenate(pts,axis=1),F,sd)
def rockfield():
    n=19000
    x=(r(n)-.5)*50;z=(r(n)-.5)*45
    w=.06+r(n)**2*.32
    y=-.38+.12*np.cos(.91*x+.3*z)+.18*np.sin(.45*z-.6*x)
    flat=lambda *ls:np.stack(ls,-1)
    T=spires(flat(x,y,z),flat(w*(r(n)-.5)*.95,.31+w*(.5+1.6*r(n)),w*(r(n)-.5)*.97),w,5,.46,.7)
    n=380;x=(r(n)-.5)*48;z=(r(n)-.5)*44;w=.03+r(n)**3*.17
    c=np.stack([x,-.2+0*x,z],-1);ax=flat(4*(r(n)-.35),r(n)*1.24+.33,r(n)*2)
    return mesh(np.concatenate([T,spires(c,ax,w,5,.016,.18)]))
def canyon():
    n=1650
    a=r(n)*6.283;z=5-r(n)*66;d=4+r(n)*4
    X=np.stack([d*np.cos(a),d*np.sin(a),z],-1)
    ax=np.stack([-np.cos(a),-np.sin(a),2.4*(r(n)-.72)],-1)*(d-1.5-r(n)*3.0)[:,None]
    ax[:,0]+=(r(n)-.5)*1.7;ax[:,1]+=(r(n)-.5)*1.4
    return mesh(spires(X,ax,.07+r(n)**1.3*.66,5,.20,.16))
def cluster():
    n=76
    org=r((n,3))-.5;org[:,1]=-1.85
    q=r(n)
    ax=np.stack([org[:,0]*2.7+(r(n)-.5)*.85,1.5+2.6*q,org[:,2]*2],-1)
    ax[0]=[.46,4.5,0]
    return mesh(spires(org,ax,.038+r(n)**1.3*.25,6,.028,.15))
def meteor():
    n=270
    q=norm(rng.normal(size=(n,3)))
    return mesh(spires(.5*q,q*(.7+.33*r((n,1))),.05+.33*r(n),6,.68,.65))
def debris():
    n=2500;ang=r(n)*pi*2;d=.38+r(n)*4.75
    c=np.stack([np.cos(ang)*d,np.sin(ang)*d,r(n)*6-3],-1)
    w=r(n)**3*.19+.006
    return mesh(spires(c,norm(r((n,3))-.5)*(w*3)[:,None],w,4,.23,.4))
def vortex():
    T=[]
    for j in range(16):
        sides=12 if j<3 else 14
        for i in range(sides):
            a0=i*2*pi/sides+j*.337
            pts=[];F=[]
            for k in range(19):
                t=k/18.;rad=.54+3.85*t
                a=a0+t*1.13
                for side in [0,1,2]:
                    wid=sin(pi*(t*.82))**.88*2*pi/sides*.88
                    th=a+wid*(0 if side==0 else .68 if side==1 else 1.)
                    h=-j*1.45+t*1.18+(.19 if side==1 else 0)
                    pts.append([rad*cos(th),rad*sin(th),h])
                if k:
                    for off in [0,1]:
                        m=k*3+off;F.extend([[m-3,m-2,m],[m-2,m+1,m]])
            T.append(tris(A([pts]),F,[.5 if j<2 else r()]))
    return mesh(np.concatenate(T))
def whip():
    # Plaited leather around a gently kinked cable
    T=[];n=440;res=10
    for j in range(7):
        u=np.linspace(0,1,n);a=20*pi*u+j*pi/3;rad=.128 if j<6 else .0
        x=-3.35+u*6.7;y=.33*np.sin(u*7.2)+rad*np.cos(a)
        z=.6*np.cos(u*6)+rad*np.sin(a)
        centers=np.stack((x,y,z),-1)
        w=.086 if j<6 else .12
        theta=np.arange(res)*pi*2/res
        Q=centers[:,None,:]+w*np.stack((theta*0,np.cos(theta),np.sin(theta)),axis=1)[None,:,:]
        faces=[]
        for k in range(n-1):
            for i in range(res):
                a=k*res+i;b=k*res+(i+1)%res
                faces.extend([[a,b,a+res],[b,b+res,a+res]])
        T.append(tris(Q.reshape(1,-1,3),faces,[j/7]))
    return mesh(np.concatenate(T))
def blades():
    n=115;q=r((n,3))-.5;q*=A([13,6,5]);ax=(r((n,3))-.5)*A([1,1,1])+A([3.5,.4,0])
    return mesh(spires(q,ax,.03+.14*r(n),4,.025,.28))

cache={}
func={0:rockfield,1:canyon,3:cluster,5:blades,6:whip,8:meteor,9:debris,10:vortex}
W,H=1920,1080
w,h=2112,1188
scene=ctx.texture((w,h),4,dtype='f2')
scene.repeat_x=False;scene.repeat_y=False
fb=ctx.framebuffer(color_attachments=[scene],depth_attachment=ctx.depth_renderbuffer((w,h)))
out=ctx.simple_framebuffer((W,H),components=4)
def make_frame(t):
    typ=0;T=t;eye=[0,3,8];tar=[0,0,3];roll=.0;foc=1.9;obj=rot(0,0,0);focus=5.5;blur=6.;exp=1.
    if t<11.88:
        T=t-5;z=12-1.28*T
        eye=[.2*sin(T*.56),2.6-.4*sin(.8*T),z];tar=[-.12,.38,z-3.8];roll=.08*sin(T*.3);focus=4.25;foc=1.91;blur=6.;exp=.86
    elif t<18.44:
        typ=1 if t<15.24 else 2;T=t-11.88
        z=1.2-7.74*T
        eye=[.16*sin(T*4.),.12*cos(T*5.),z]
        tar=[.44*sin(T*1.62),.46+.31*sin(T*3.),z-3.3];roll=T*.69+.29*sin(T*3.)
        foc=1.47;focus=6.3;blur=3.4
        if typ==2:
            T=t-15.24
            eye=[1.17*sin(T*.7),-1.19,1-8.2*T]
            tar=[.93,-1.74,-3.1-8.2*T];roll=-1.52+.33*cos(T*3.03);foc=2.65;exp=1.25
    elif t<24.88:
        T=t-23.4;typ=2;eye=[0,0,-16+s(T*1.4)*11+3*T];tar=[0,0,-30];foc=1.18;roll=.43+.29*T;exp=.53;blur=4
    elif t<26 or 27.28<=t<29.16 or 32.76<=t<34.64 or 36.08<=t<38.04 or 40.32<=t<41.96 or 42.76<=t<45.68:
        typ=4 if t<28.28 or t>32 else 0
        T=(t-24)*.61;z=7.-(T%8.)
        eye=[.47,1.67,z];tar=[0,.0,z-2.58];foc=2.65+.08*cos(T);roll=.18*sin(t);focus=2.6;blur=5.;exp=.92
    elif 31.64<=t<32.76:
        typ=5;T=t-31.64;eye=[2.7-4*T,0,5.4];tar=[1.83-4*T,0,0];foc=2.31;roll=-.57;focus=5;blur=10.
    elif 34.64<=t<36.08 or 45.68<=t<46.72:
        typ=6;T=(t-34.64) if t<37 else t-45.68
        eye=[1.03-T,.32,3.82-.37*T];tar=[.72-T*.57,0,0];roll=-.91;foc=2.31;focus=3.5;blur=13.;obj=rot(-.64+T*.21,.9*T,.12)
    elif t<68:
        typ=3;T=t-(26 if t<27.28 else 29.16 if t<32 else 41.96)
        eye=[0,.23,7.8-.41*T];tar=[0,.31,0];roll=-.08;foc=1.98;focus=7.2;blur=8.;obj=rot(.48*T,0.,.12)
        if 29.16<=t<31.64:eye=[0,.36,5.-T*.49];foc=2.65;roll=-.42;focus=4
    elif t<74.32:
        typ=7;T=t-68.24;blur=0.;exp=1.04
    elif t<76.2:
        typ=8;T=t-74.32;obj=rot(T*1.8,.43+T*1.28,T*.42);eye=[.11,.33,4.48-.34*T];tar=[-.18,.13,0];foc=2.02;focus=3.38;blur=4.;exp=.83
    elif t<77.36:
        typ=9;T=t-76.2;obj=rot(.08*T,.28*T,T*.27);eye=[0,0,3.8+8*T];tar=[0,0,0];foc=1.94;focus=4;blur=2.2
    elif t<81.08:
        typ=10;T=t-77.36
        z=2.8+44.*(1.-s(T*.76)) if T<1.3158 else 2.8-((T-1.3158)*8.94)
        eye=[.15*sin(T*5.),-.03,z];tar=[.01,.07,z-4.];roll=.17*sin(T*3.1);foc=1.47;focus=max(3.,z);blur=2.;exp=.76
    else:
        typ=12;T=t-81.2;blur=0.;exp=.94
    M=look(eye,tar,roll,foc)
    settings=dict(T=T,mode=typ,M=M,R=obj,eye=A(eye),focus=focus,blur=blur,exposure=exp)
    geo_id={2:1,4:0}.get(typ,typ)
    fb.use();fb.clear(0.,0.,0.,1.);noise.use(3);ctx.disable(gl.DEPTH_TEST)
    setU(sky,**settings);skyVA.render(vertices=3)
    if geo_id in func:
        if geo_id not in cache:cache[geo_id]=func[geo_id]()
        ctx.enable(gl.DEPTH_TEST);setU(main,**settings);cache[geo_id].render()
    scene.build_mipmaps(0,7);scene.use(0)
    ctx.disable(gl.DEPTH_TEST);out.use()
    setU(lens,**settings);lensVA.render(vertices=3)
    return out.read(components=4)
def all_frames():
    return [n for n in range(plan['frames']) if any(a<=n/25<b for a,b in [(5.08,11.28),(11.88,18.44),(23.4,32.76),(32.76,38.04),(40.32,44.92),(45.68,46.72),(68.24,86.04)])]
if __name__=='__main__':
    start=time.time()
    if len(sys.argv)>1 and sys.argv[1]=='full':
        ids=all_frames()
        for idx,k in enumerate(ids):
            dest=WORK/('%04d.rgba'%k)
            if dest.exists() and dest.stat().st_size==W*H*4:continue
            dest.write_bytes(make_frame(k/25))
            if idx%75==0:print(idx,len(ids),k,round(time.time()-start,1),flush=True)
    else:
        a=[6.,10.2,12.5,14.88,16,18,24,25.2,26.6,28.6,30,32.4,35.2,43.4,69,72,74.7,75.8,76.65,77.86,78.67,79.64,80.65,82.6]
        c=Image.new('RGB',(1600,6*225))
        for i,t in enumerate(a):
            pic=Image.frombytes('RGBA',(W,H),make_frame(t)).resize((400,225))
            c.paste(pic,((i%4)*400,(i//4)*225))
        c.save(WORK/'gpu.jpg',quality=91)
    print('rendered',round(time.time()-start,1))

