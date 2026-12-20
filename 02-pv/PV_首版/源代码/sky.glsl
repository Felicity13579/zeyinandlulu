in vec2 uv;
mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec2 p=(uv-.5)*vec2(1.7778,1.);
 vec3 c=vec3(.009,.009,.016);
 if(mode==1||mode==2)c+=mix(vec3(.02),vec3(2.,1.91,1.85),1.-smoothstep(.0,.47,length(p-vec2(.0,.14))));
 if(mode==0||mode==4)c=vec3(.010,.012,.016)+vec3(.10,.12,.15)*smoothstep(.24,.64,p.y);
 if(mode==3||mode==5||mode==6)c+=vec3(.02,.02,.026)*(1.-smoothstep(.05,.64,length(p)));
 if(mode==7){
     vec2 a=R(-.49)*vec2(p.x+.035,p.y-.074);
     vec2 b=a*vec2(1.08,5.3+1.42*sin(1.84*T));
     float phi=atan(b.y,b.x),d=length(b);
     float s=phi-1.8*T;
     vec2 circle=vec2(cos(s-d*2.3),sin(s-d*2.3));
     float q=d+.23*fbm(circle*1.56+vec2(.72*d,.2*T))+.075*sin(3.*phi-.94*T+2.*d);
     float curl=fbm(vec2(q*8.,1.)+circle*.43+vec2(-T*.9,0.));
     float ridge=fbm(vec2(q*33.-T*3.,0.)+circle*.76);
     float fine=fbm(vec2(q*152.-T*15.,1.)+circle*1.3);
     float flow=mix(curl,ridge,.33)+.09*(fine-.5);
     float w=smoothstep(.23,.72,flow);
     c=mix(vec3(.024,.004,.021),vec3(1.05,.037,.088),w*w);
     c+=vec3(1.,.7,.71)*pow(sat((ridge-.39)*2.25),4.)*(.15+.93*smoothstep(.3,.76,curl));
     c+=vec3(1.,.22,.29)*pow(sat(fine*1.6-.38),6.)*.45;
     float filament=1.-smoothstep(.0,.011,abs(q-1.04-.12*sin(T*2.4)));
     c+=mix(vec3(.73,.55,.65),vec3(1.,.65,.11),smoothstep(1.68,2.4,T))*filament*(.45+.26*sin(s));
     c*=.74+.49*sin(2.*s+d*1.3);
     c+=vec3(.35,.23,.3)*.11/max(.065,length(b));
     float streak=abs(a.x-.015*sin(a.y*6.));
     c+=vec3(.50,.85,1.)*exp(-streak*216.-abs(a.y)*7.)*2.;
     c+=vec3(.61,.9,1.)*.005/max(.001,length(a));
     c=mix(red*1.28,c,smoothstep(0.,.22,T));
 }
 if(mode==8||mode==9||mode==10){
    float dust=fbm(p*5.+T*.034);
    c+=mix(vec3(.036,.047,.06),red*.21,smoothstep(.73,1.46,T+float(mode-9)))*dust;
    if(mode==10)c+=red*.33*(1.-smoothstep(.0,.44,length(p)));
 }
 if(mode==12){
    vec2 w=p+vec2(.0,.07);
    float f=fbm(w*2.5+vec2(.058*T,-T*.011));
    float q=fbm(w*5.2+vec2(-.03*T,f*.6));
    float l=fbm(w*9.+vec2(.057*T,.91*q));
    float lit=sat(f*1.24+q*.7+l*.37-.43);
    float zone=exp(-pow(length(w*vec2(.9,.90)),2.)*2.35);
    c=mix(vec3(.011,.01,.022),vec3(.55,.041,.087),pow(lit,1.6)*zone);
    c+=vec3(1.,.25,.22)*pow(sat(q*1.7-.39),3.)*exp(-length(p-vec2(.02,.505))*2.62);
    c+=vec3(.126,.109,.157)*(1.-smoothstep(.1,.58,abs(w.y+.37*w.x)))*q;
    vec2 a=vec2(abs(p.x),p.y);
    float k=a.y-a.x*.51;
    float beam=(1.-smoothstep(.026,.032,abs(k+.115)))*smoothstep(.03,.7,a.x);
    beam+=.7*(1.-smoothstep(.092,.096,abs(k+.36)))*smoothstep(.21,.61,a.x);
    beam+=.5*(1.-smoothstep(.015,.017,abs(k+.44)))*smoothstep(.08,.76,a.x);
    c*=1.-sat(beam)*.85;
    c+=vec3(.4,.096,.125)*smoothstep(.38,.81,l)*exp(-length(w-vec2(0,-.22)));
    c*=.81+.23*smoothstep(.04,.38,length(p));
 }
 frag=vec4(c,80.);
}
